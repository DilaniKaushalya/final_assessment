const assert = require("node:assert/strict");
const { getRemediation } = require("./remediationGuide");

let passed = 0;
let failed = 0;

function test(name, runTest) {
  try {
    runTest();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (error) {
    failed++;
    console.log(`FAIL: ${name}`);
    console.log(error.message);
  }
}

// Test colour contrast recommendation.
test("Colour contrast remediation", () => {
  const result = getRemediation("color-contrast", {
    html: "<b>Free Penguins</b>",
    failureSummary:
      "Element has insufficient color contrast of 4.5 " +
      "(foreground color: #41545d, background color: #a9b8bf, " +
      "expected contrast ratio of 4.5:1)"
  });

  assert.ok(result.recommendation.includes("#41545d"));
  assert.ok(result.recommendation.includes("#a9b8bf"));
  assert.ok(result.codeExample.includes("color:"));
});

// Test contrast ratio rounding.
test("Contrast ratio rounding warning", () => {
  const result = getRemediation("color-contrast", {
    html: "<p>Sample text</p>",
    failureSummary:
      "Element has insufficient color contrast ratio of 4.5 " +
      "(foreground color: #41545d, background color: #a9b8bf, " +
      "expected contrast ratio of 4.5:1)"
  });

  assert.ok(result.recommendation.includes("approximately"));
  assert.ok(result.recommendation.includes("rounding"));
});

// Test image links with missing alt text.
test("Image link with missing alt", () => {
  const result = getRemediation("link-name", {
    html: '<a href="home.html"><img src="logo.png"></a>'
  });

  assert.ok(result.codeExample.includes('alt="Home"'));
  assert.ok(result.codeExample.includes('href="home.html"'));
  assert.ok(result.codeExample.includes('src="logo.png"'));
});

// Test image links with empty alt text.
test("Image link with empty alt", () => {
  const result = getRemediation("link-name", {
    html: '<a href="/contact"><img src="icon.png" alt=""></a>'
  });

  assert.ok(result.codeExample.includes('alt="Contact"'));
  assert.ok(result.codeExample.includes('href="/contact"'));
});

// Test links without accessible names.
test("Empty text link", () => {
  const result = getRemediation("link-name", {
    html: '<a href="/about"></a>'
  });

  assert.ok(result.codeExample.includes('aria-label="About"'));
  assert.ok(result.codeExample.includes('href="/about"'));
});

// Test iframe with a missing title.
test("YouTube iframe title", () => {
  const result = getRemediation("frame-title", {
    html: '<iframe src="https://www.youtube.com/embed/test" width="560"></iframe>'
  });

  assert.ok(result.codeExample.includes('title="YouTube video"'));
  assert.ok(result.codeExample.includes('width="560"'));
  assert.ok(result.codeExample.includes(
    'src="https://www.youtube.com/embed/test"'
  ));
});

// Test iframe with an empty title.
test("Vimeo iframe title", () => {
  const result = getRemediation("frame-title", {
    html: '<iframe src="https://player.vimeo.com/video/123" title=""></iframe>'
  });

  assert.ok(result.codeExample.includes('title="Vimeo video"'));
});

// Test empty heading with existing attributes.
test("Empty heading attributes", () => {
  const result = getRemediation("empty-heading", {
    html: '<h2 class="section-title"></h2>'
  });

  assert.ok(result.codeExample.includes('class="section-title"'));
  assert.ok(result.codeExample.includes("Describe section content"));
  assert.ok(result.codeExample.includes("</h2>"));
});

// Test empty heading with child elements.
test("Empty heading child elements", () => {
  const result = getRemediation("empty-heading", {
    html: '<h3><span class="icon"></span></h3>'
  });

  assert.ok(result.codeExample.includes('<span class="icon"></span>'));
  assert.ok(result.codeExample.includes("Describe section content"));
  assert.ok(result.codeExample.includes("</h3>"));
});

// Test a potentially decorative image.
test("Decorative image alternative text", () => {
  const result = getRemediation("image-alt", {
    html: '<img src="border.png" role="presentation">'
  });

  assert.ok(result.codeExample.includes('alt=""'));
  assert.ok(result.recommendation.includes("decorative"));
  assert.ok(result.recommendation.includes("Confirm"));
});

// Test an informative image.
test("Informative image alternative text", () => {
  const result = getRemediation("image-alt", {
    html: '<img src="product.jpg">'
  });

  assert.ok(
    result.codeExample.includes('alt="Describe the image"')
  );
  assert.ok(result.recommendation.includes("placeholder"));
});

// Test an image inside a link.
test("Linked image alternative text", () => {
  const result = getRemediation("image-alt", {
    html: '<a href="/about"><img src="icon.png"></a>'
  });

  assert.ok(
    result.codeExample.includes('alt="Describe the link destination"')
  );
});

// Test keyboard warning for an image link.
test("Image link keyboard focus warning", () => {
  const result = getRemediation("link-name", {
    html: '<a href="home.html" onfocus="blur();"><img src="logo.png"></a>'
  });

  assert.ok(result.recommendation.includes("removes focus"));
  assert.ok(result.recommendation.includes("keyboard"));
  assert.ok(result.codeExample.includes('alt="Home"'));
});

// Test keyboard warning for a normal link.
test("Text link keyboard focus warning", () => {
  const result = getRemediation("link-name", {
    html: '<a href="/about" onfocus="blur();"></a>'
  });

  assert.ok(result.recommendation.includes("removes focus"));
  assert.ok(result.recommendation.includes("keyboard"));
  assert.ok(result.codeExample.includes('aria-label="About"'));
});

// Ensure normal links do not receive unnecessary warnings.
test("Link without keyboard focus removal", () => {
  const result = getRemediation("link-name", {
    html: '<a href="/contact"></a>'
  });

  assert.ok(!result.recommendation.includes("removes focus"));
  assert.ok(result.codeExample.includes('aria-label="Contact"'));
});

console.log("\n--- Test Summary ---");
console.log(`Total tests: ${passed + failed}`);
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);

if (failed > 0) {
  process.exitCode = 1;
}