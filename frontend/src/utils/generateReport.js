import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

// Readable names for affected user groups.
const userGroupNames = {
  B: 'Blind / screen reader',
  LV: 'Low vision / colour vision',
  M: 'Motor impairment',
  C: 'Cognitive / learning',
};

// AccessPilot report colours.
const colours = {
  navy: [13, 33, 71],
  blue: [30, 78, 157],
  grey: [82, 100, 126],
  light: [244, 247, 252],
  red: [185, 28, 28],
  orange: [180, 83, 9],
  green: [21, 128, 61],
};

export function generateReport(results) {
  if (!results || !Array.isArray(results.violations)) {
    throw new Error('Assessment results are unavailable.');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  let y = 20;

  const violations = results.violations;

  // Count detected issue types by priority.
  const priorityCounts = {
    High: violations.filter(
      (issue) => issue.priority === 'High'
    ).length,

    Medium: violations.filter(
      (issue) => issue.priority === 'Medium'
    ).length,

    Low: violations.filter(
      (issue) => issue.priority === 'Low'
    ).length,
  };

  // Add a new page when more space is required.
  function ensureSpace(height) {
    if (y + height > pageHeight - 20) {
      doc.addPage();
      y = 20;
    }
  }

  // Add a section heading.
  function addHeading(text) {
    ensureSpace(22);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...colours.navy);

    doc.text(text, margin, y);

    y += 8;
  }

  // Add readable text with automatic page breaks.
  function addParagraph(text, options = {}) {
    const fontSize = options.fontSize || 10;
    const font = options.font || 'helvetica';
    const style = options.style || 'normal';

    doc.setFont(font, style);
    doc.setFontSize(fontSize);
    doc.setTextColor(...colours.grey);

    const lines = doc.splitTextToSize(
      String(text ?? 'Not available'),
      contentWidth
    );

    const lineHeight = fontSize * 0.42;

    lines.forEach((line) => {
      ensureSpace(lineHeight + 2);

      doc.text(line, margin, y);
      y += lineHeight;
    });

    y += options.spacingAfter ?? 3;
  }

  // Add a label followed by its value.
function addField(label, value) {
  ensureSpace(15);

  addParagraph(label, {
    style: 'bold',
    fontSize: 10,
    spacingAfter: 1,
  });

  addParagraph(value, {
    spacingAfter: 3,
  });
}

 // Add HTML code using a monospace font.
function addCode(label, code) {
  const codeText = code || 'No code example available.';

  doc.setFont('courier', 'normal');
  doc.setFontSize(8);

  const codeLines = doc.splitTextToSize(
    codeText,
    contentWidth
  );

  const requiredHeight = 10 + codeLines.length * 3.36;

  // Keep short code blocks together when possible.
  const availablePageHeight = pageHeight - 40;

  if (requiredHeight <= availablePageHeight) {
    ensureSpace(requiredHeight);
  } else {
    ensureSpace(20);
  }

  addParagraph(label, {
    style: 'bold',
    spacingAfter: 1,
  });

  addParagraph(codeText, {
    font: 'courier',
    fontSize: 8,
    spacingAfter: 3,
  });
}

  // Convert user group codes into readable names.
  function getUserGroups(groups = []) {
    return groups.length
      ? groups
          .map((group) => userGroupNames[group] || group)
          .join(', ')
      : 'Not specified';
  }

  // Format the saved assessment date.
  function getAssessmentDate() {
    if (!results.createdAt) {
      return 'Not recorded in current results';
    }

    const value = results.createdAt;

    const date = new Date(
      value.includes('T')
        ? value
        : value.replace(' ', 'T') + 'Z'
    );

    return Number.isNaN(date.getTime())
      ? 'Not available'
      : date.toLocaleString('en-GB');
  }

  // Generate a consistent table design.
  function addTable(head, body) {
    ensureSpace(25);

    autoTable(doc, {
      startY: y,
      head: [head],
      body,

      margin: {
        top: 20,
        bottom: 20,
        left: margin,
        right: margin,
      },

      theme: 'grid',

      styles: {
        font: 'helvetica',
        fontSize: 9,
        cellPadding: 3,
        overflow: 'linebreak',
        textColor: colours.navy,
      },

      headStyles: {
        fillColor: colours.navy,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },

      alternateRowStyles: {
        fillColor: colours.light,
      },
    });

    y = doc.lastAutoTable.finalY + 10;
  }

  // Report header.
  doc.setFillColor(...colours.navy);
  doc.rect(0, 0, pageWidth, 43, 'F');

  doc.setTextColor(255, 255, 255);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('AccessPilot', margin, 12);

  doc.setFontSize(19);
  doc.text(
    'Accessibility Assessment Report',
    margin,
    23
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    'Developer-focused automated accessibility assessment',
    margin,
    33
  );

  y = 55;

  // Section 01: Assessment overview.
  addHeading('01. Assessment overview');

  addField('Website URL', results.url || 'Not available');

  addField(
    'Page title',
    results.pageTitle || 'Not available'
  );

  addField(
    'Assessment ID',
    results.scanId || 'Not available'
  );

  addField('Assessment date', getAssessmentDate());

  addField(
    'Report generated',
    new Date().toLocaleString('en-GB')
  );

  // Section 02: Priority summary.
  addHeading('02. Accessibility summary');

  addTable(
    ['Category', 'Detected issue types'],
    [
      ['Total', violations.length],
      ['High priority', priorityCounts.High],
      ['Medium priority', priorityCounts.Medium],
      ['Low priority', priorityCounts.Low],
    ]
  );

  addParagraph(
    'Priority levels are assigned using AccessPilot project-defined rules. They are not official WCAG severity ratings.'
  );

  // Section 03: Detected accessibility issues.
  addHeading('03. Detected accessibility issues');

  if (violations.length === 0) {
    addParagraph(
      'No violations were detected among the selected accessibility rules. Manual accessibility testing is still recommended.'
    );
  } else {
    addTable(
      [
        'Issue',
        'Priority',
        'Affected elements',
        'WCAG',
      ],

      violations.map((issue) => [
        issue.help || issue.id,
        issue.priority || 'Unclassified',
        issue.totalAffectedElements || 0,
        issue.wcagCriteria?.join(', ') ||
          'Best practice',
      ])
    );
  }

  // Section 04: Detailed remediation guidance.
  addHeading('04. Detailed remediation guidance');

  if (violations.length === 0) {
    addParagraph(
      'No remediation guidance is required for the detected results.'
    );
  }

  violations.forEach((issue, index) => {
    ensureSpace(30);

    addHeading(
      `${index + 1}. ${issue.id}`
    );

    addField(
      'Issue description',
      issue.help || issue.description
    );

    addField(
      'Priority',
      issue.priority || 'Unclassified'
    );

    addField(
      'Affected user groups',
      getUserGroups(issue.affectedUserGroups)
    );

    addField(
      'Accessibility barrier',
      issue.explanation || 'Not specified'
    );

    addField(
      'WCAG criteria',
      issue.wcagCriteria?.join(', ') ||
        'Best practice'
    );

    addField(
      'Remediation recommendation',
      issue.remediation || 'Not available'
    );

    // Include the affected HTML elements.
    const elements = issue.elements || [];

    elements.forEach((element, elementIndex) => {
      ensureSpace(35);

      addParagraph(
  `Affected element ${elementIndex + 1}`,
  {
    style: 'bold',
    spacingAfter: 2,
  }
);

      const selector = Array.isArray(element.target)
        ? element.target.join(' > ')
        : element.target || element.selector;

      addField(
        'CSS selector',
        selector || 'Not available'
      );

      addCode(
        'Original HTML',
        element.html || element.outerHTML
      );
    });

    // Include the suggested remediation example.
    addCode(
  'Suggested code example (first affected element)',
  issue.codeExample
);

    if (issue.helpUrl) {
      addField('Further guidance', issue.helpUrl);
    }

   addParagraph(
  'The suggested code is based on the first affected element. Review and adapt the recommendation for each affected element before applying changes.'
);

    y += 5;
  });

  // Section 05: Re-scan comparison.
  if (results.comparison?.summary) {
    const comparison = results.comparison;
    const summary = comparison.summary;

    addHeading('05. Re-scan comparison');

    addField(
      'Previous assessment ID',
      results.previousScanId || 'Not available'
    );

    addTable(
      ['Comparison category', 'Issue types'],
      [
        ['Previous issues', summary.previousTotal],
        ['Current issues', summary.currentTotal],
        ['Resolved', summary.resolvedCount],
        ['Remaining', summary.remainingCount],
        ['New', summary.newCount],
        ['Net reduction', summary.netIssueReduction],
      ]
    );

    const comparisonIssues = [
      ...(comparison.resolvedIssues || []),
      ...(comparison.remainingIssues || []),
      ...(comparison.newIssues || []),
    ];

    if (comparisonIssues.length > 0) {
      addTable(
        [
          'Issue',
          'Previous elements',
          'Current elements',
          'Status',
        ],

        comparisonIssues.map((issue) => [
          issue.id,
          issue.previousAffectedElements || 0,
          issue.currentAffectedElements || 0,
          issue.status,
        ])
      );
    }

    addParagraph(
      'Comparison results are based on detected rule types and affected element counts, not individual element matching.'
    );
  }

  // Final section: Assessment limitations.
  // Final section: Assessment limitations.
addHeading(
  results.comparison?.summary
    ? '06. Assessment limitations'
    : '05. Assessment limitations'
);

addParagraph(
  'AccessPilot performs an automated assessment of a single public webpage using a selected set of accessibility rules. This report does not certify full WCAG compliance. Some accessibility barriers require manual evaluation and testing with assistive technologies. Affected user groups represent potential accessibility impacts. Suggested remediation examples require developer review.',
  {
    fontSize: 9,
    spacingAfter: 2,
  }
);

  // Add a footer and page number to every page.
  const totalPages = doc.getNumberOfPages();

  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);

    doc.setDrawColor(213, 226, 244);

    doc.line(
      margin,
      pageHeight - 15,
      pageWidth - margin,
      pageHeight - 15
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...colours.grey);

    doc.text(
      'Generated by AccessPilot',
      margin,
      pageHeight - 9
    );

    doc.text(
      `Page ${page} of ${totalPages}`,
      pageWidth - margin,
      pageHeight - 9,
      { align: 'right' }
    );
  }

  // Create a readable PDF filename.
  let websiteName = 'website';

  try {
    websiteName = new URL(results.url).hostname;
  } catch {
    // Use the default filename if the URL is unavailable.
  }

  const safeName = websiteName.replace(
    /[^a-zA-Z0-9.-]/g,
    '-'
  );

  const scanId = results.scanId || 'assessment';

  doc.save(
    `AccessPilot-${safeName}-Scan-${scanId}.pdf`
  );
}