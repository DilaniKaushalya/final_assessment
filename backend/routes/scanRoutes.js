
const express = require("express");
const db = require("../database/database");
const { scanWebsite } = require("../accessibilityScanner");
const { validateWebsiteUrl } = require("../utils/urlValidator");
const { verifyToken } = require("../Middleware/authMiddleware");
const { compareScanResults } = require("../utils/scanComparison");

const router = express.Router();

// Run an accessibility scan and save the results
router.post("/", verifyToken, async (req, res) => {
  try {
    const { url } = req.body;
    const userId = req.user.userId;

    // Check whether the user has entered a URL
    if (!url) {
      return res.status(400).json({
        success: false,
        message: "Please provide a website URL.",
      });
    }

    // Validate the URL before scanning
    const validatedUrl = await validateWebsiteUrl(url);

    // Run the accessibility scan
    const results = await scanWebsite(validatedUrl.href);

    // Count issues based on their priority
    const violations = results.violations || [];

    const highPriority = violations.filter(
      (issue) => issue.priority === "High"
    ).length;

    const mediumPriority = violations.filter(
      (issue) => issue.priority === "Medium"
    ).length;

    const lowPriority = violations.filter(
      (issue) => issue.priority === "Low"
    ).length;

    // Prepare the database query
    const saveScan = db.prepare(`
      INSERT INTO scans (
        user_id,
        url,
        page_title,
        total_violations,
        high_priority,
        medium_priority,
        low_priority,
        scan_results
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Save the scan under the logged-in user's account
    const savedScan = saveScan.run(
      userId,
      validatedUrl.href,
      results.pageTitle || "",
      results.totalViolations,
      highPriority,
      mediumPriority,
      lowPriority,
      JSON.stringify(results)
    );

    // Retrieve the actual assessment date from the saved scan.
      const scanRecord = db.prepare(`
        SELECT created_at
        FROM scans
        WHERE id = ? AND user_id = ?
      `).get(savedScan.lastInsertRowid, userId);

    // Return the scan results and saved scan ID
    return res.status(200).json({
      success: true,
      message: "Accessibility scan completed successfully.",
      data: {
        ...results,
        scanId: Number(savedScan.lastInsertRowid),
        url: validatedUrl.href,
        createdAt: scanRecord.created_at,
      },
    });
  } catch (error) {
    console.error("Scan error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// Get all previous scans of the logged-in user
router.get("/history", verifyToken, (req, res) => {
  try {
    const userId = req.user.userId;

    // Retrieve scans from newest to oldest
    const scans = db.prepare(`
      SELECT
        id,
        url,
        page_title,
        total_violations,
        high_priority,
        medium_priority,
        low_priority,
        previous_scan_id,
        created_at
      FROM scans
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
    `).all(userId);

    return res.status(200).json({
      success: true,
      message: "Scan history retrieved successfully.",
      data: scans,
    });
  } catch (error) {
    console.error("Scan history error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve scan history.",
    });
  }
});

// Get the complete results of a selected scan
router.get("/history/:id", verifyToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const scanId = Number(req.params.id);

    // Check whether the scan ID is valid
    if (!Number.isSafeInteger(scanId) || scanId < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid scan ID.",
      });
    }

    // Find the scan belonging to the logged-in user
    const scan = db.prepare(`
      SELECT *
      FROM scans
      WHERE id = ? AND user_id = ?
    `).get(scanId, userId);

    if (!scan) {
      return res.status(404).json({
        success: false,
        message: "Scan not found.",
      });
    }

    // Convert stored JSON back into scan results
    const results = JSON.parse(scan.scan_results);

    return res.status(200).json({
      success: true,
      message: "Scan results retrieved successfully.",
      data: {
        ...results,
        scanId: scan.id,
        url: scan.url,
        createdAt: scan.created_at,
        previousScanId: scan.previous_scan_id,
      },
    });
  } catch (error) {
    console.error("Scan details error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve scan results.",
    });
  }
});
// Re-scan a previously assessed website and compare the results
router.post("/rescan/:id", verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const previousScanId = Number(req.params.id);

    // Validate the previous scan ID
    if (!Number.isSafeInteger(previousScanId) || previousScanId < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid scan ID.",
      });
    }

    // Find the previous scan belonging to the logged-in user
    const previousScan = db.prepare(`
      SELECT *
      FROM scans
      WHERE id = ? AND user_id = ?
    `).get(previousScanId, userId);

    if (!previousScan) {
      return res.status(404).json({
        success: false,
        message: "Previous scan not found.",
      });
    }

    // Retrieve the previous accessibility results
    const previousResults = JSON.parse(
      previousScan.scan_results
    );

    // Validate the original website URL again
    const validatedUrl = await validateWebsiteUrl(
      previousScan.url
    );

    // Run a new accessibility assessment
    const currentResults = await scanWebsite(
      validatedUrl.href
    );

    // Compare the previous and current results
    const comparison = compareScanResults(
      previousResults,
      currentResults
    );

    // Count the current issues by priority
    const violations = currentResults.violations || [];

    const highPriority = violations.filter(
      (issue) => issue.priority === "High"
    ).length;

    const mediumPriority = violations.filter(
      (issue) => issue.priority === "Medium"
    ).length;

    const lowPriority = violations.filter(
      (issue) => issue.priority === "Low"
    ).length;

    // Include the comparison in the saved results
    const resultsWithComparison = {
      ...currentResults,
      comparison,
    };

    // Save the new scan and link it to the previous scan
    const savedScan = db.prepare(`
      INSERT INTO scans (
        user_id,
        url,
        page_title,
        total_violations,
        high_priority,
        medium_priority,
        low_priority,
        scan_results,
        previous_scan_id
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      userId,
      validatedUrl.href,
      currentResults.pageTitle || "",
      currentResults.totalViolations,
      highPriority,
      mediumPriority,
      lowPriority,
      JSON.stringify(resultsWithComparison),
      previousScanId
    );

    // Retrieve the assessment date of the new scan.
      const scanRecord = db.prepare(`
        SELECT created_at
        FROM scans
        WHERE id = ? AND user_id = ?
      `).get(savedScan.lastInsertRowid, userId);

    // Return the new assessment and comparison results
    return res.status(200).json({
      success: true,
      message: "Website re-scanned successfully.",
      data: {
        ...resultsWithComparison,
        scanId: Number(savedScan.lastInsertRowid),
        previousScanId,
        url: validatedUrl.href,
        createdAt: scanRecord.created_at,
      },
    });

  } catch (error) {
    console.error("Re-scan error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to complete the website re-scan.",
    });
  }
});

module.exports = router;
