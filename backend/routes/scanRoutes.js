const express = require("express");
const { scanWebsite } = require("../accessibilityScanner");
const { validateWebsiteUrl } = require("../utils/urlValidator");

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({
        success: false,
        message: "Please provide a website URL.",
      });
    }

    const validatedUrl = await validateWebsiteUrl(url);
    const results = await scanWebsite(validatedUrl.href);

    return res.status(200).json({
      success: true,
      message: "Accessibility scan completed successfully.",
      data: results,
    });
  } catch (error) {
    console.error("Scan error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;