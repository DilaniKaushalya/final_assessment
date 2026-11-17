
function getRemediation(issueId, node) {
  const html = (node?.html || "").toLowerCase();

  switch (issueId) {
    case "image-alt":
      return {
        recommendation:
          "This image is missing alternative text. If it provides important information, add a meaningful description. If it is purely decorative, use an empty alt attribute.",
        codeExample:
          '<img src="image.jpg" alt="Description of the image">',
      };

    case "color-contrast":
      return {
        recommendation:
          "The detected text does not have sufficient contrast with its background. Choose colours that meet the WCAG contrast requirements.",
        codeExample:
          '<p style="color: #1a1a1a; background: #ffffff;">Readable text</p>',
      };

    case "label":
      if (html.includes('type="email"')) {
        return {
          recommendation:
            "This email input needs a visible label that clearly identifies it.",
          codeExample:
            '<label for="email">Email address</label>\n<input type="email" id="email" name="email">',
        };
      }

      if (html.includes('type="password"')) {
        return {
          recommendation:
            "This password input needs a visible label that explains what the user should enter.",
          codeExample:
            '<label for="password">Password</label>\n<input type="password" id="password" name="password">',
        };
      }

      return {
        recommendation:
          "This form input needs a visible label. Associate the label with the input using matching for and id attributes.",
        codeExample:
          '<label for="name">Name</label>\n<input type="text" id="name" name="name">',
      };

    case "link-name":
      return {
        recommendation:
          "This link does not have a clear accessible name. Add descriptive text that explains where the link will take the user.",
        codeExample:
          '<a href="/about">Learn more about our services</a>',
      };

    case "button-name":
      if (html.includes('type="submit"')) {
        return {
          recommendation:
            "This submit button has no accessible name. Add text that clearly describes its action.",
          codeExample:
            '<button type="submit">Submit form</button>',
        };
      }

      return {
        recommendation:
          "This button has no accessible name. Add descriptive text or an appropriate aria-label.",
        codeExample:
          '<button type="button">Open menu</button>',
      };

    case "html-has-lang":
      return {
        recommendation:
          "The HTML element is missing a language attribute. Add the correct language code for the page content.",
        codeExample:
          '<html lang="en">',
      };

    case "document-title":
      return {
        recommendation:
          "The page is missing a document title. Add a meaningful title that describes the page content.",
        codeExample:
          '<head>\n  <title>About Our Services</title>\n</head>',
      };

    case "frame-title":
      return {
        recommendation:
          "This iframe needs a descriptive title so users can understand its purpose.",
        codeExample:
          '<iframe src="https://example.com" title="Example website"></iframe>',
      };

    case "heading-order":
      return {
        recommendation:
          "The heading structure skips a heading level. Arrange headings in a logical hierarchy based on the page content.",
        codeExample:
          '<h1>Main Heading</h1>\n<h2>Section Heading</h2>\n<h3>Subsection Heading</h3>',
      };

    case "empty-heading":
      return {
        recommendation:
          "This heading has no text. Add a meaningful heading or remove the empty heading element if it is not needed.",
        codeExample:
          '<h2>Our Services</h2>',
      };

    default:
      return {
        recommendation:
          "Review this HTML element and follow the relevant accessibility guidance.",
        codeExample: "",
      };
  }
}

module.exports = { getRemediation };
