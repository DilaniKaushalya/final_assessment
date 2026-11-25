
function getRemediation(issueId, node) {
  const html = node?.html || "";
  const lowerHtml = html.toLowerCase();

  switch (issueId) {
    case "image-alt": {
      // Find the image element in the detected HTML.
      const imageMatch = html.match(/<img\b[^>]*>/i);

      if (!imageMatch) {
        return {
          recommendation:
            "This image needs alternative text. Add a meaningful description if it provides information, or use an empty alt attribute if it is decorative.",
          codeExample:
            '<img src="image.jpg" alt="Description of the image">',
        };
      }

      const imageHtml = imageMatch[0];

      // Check whether the image already has an alt attribute.
      const hasAlt = /\s+alt(?:\s*=|\s|\/?>)/i.test(imageHtml);

      if (hasAlt) {
        return {
          recommendation:
            "Review the existing alternative text. It should describe the image's purpose in context. Decorative images should use an empty alt attribute.",
          codeExample: imageHtml,
        };
      }

      // Check whether the available HTML contains an image link.
      const isLinkedImage = /<a\b/i.test(html);

      let recommendation =
        "This image is missing an alt attribute. If it provides useful information, add a meaningful description. If it is purely decorative, use an empty alt attribute.";

      let suggestedAlt = "Describe the image";

      if (isLinkedImage) {
        recommendation =
          "This image is inside a link and is missing alternative text. If the image provides the link's accessible name, describe the link destination or action. Check whether the link already has another accessible name.";

        suggestedAlt = "Describe the link destination";
      }

      // Add the missing alt attribute without changing
      // the original image attributes.
      const fixedImageHtml = imageHtml.replace(
        /<img\b/i,
        `<img alt="${suggestedAlt}"`
      );

      const fixedHtml = html.replace(
        imageHtml,
        () => fixedImageHtml
      );

      return {
        recommendation:
          recommendation +
          " The suggested alternative text is a placeholder. Review it before applying the fix.",
        codeExample: fixedHtml,
      };
    }

   
case "aria-required-attr": {
  const failureSummary = node?.failureSummary || "";

  // Identify missing ARIA attributes from axe-core feedback.
  const missingAttributes = [
    ...new Set(
      (failureSummary.match(/aria-[a-z-]+/gi) || [])
        .map(attribute => attribute.toLowerCase())
    ),
  ];

  // Find the original opening tag.
  const elementMatch = html.match(
    /<[a-z][a-z0-9-]*\b[^>]*>/i
  );

  if (!elementMatch || missingAttributes.length === 0) {
    return {
      recommendation:
        "Review the element's role and axe-core failure details. Add the required ARIA attributes and ensure their values reflect the actual element state.",
      codeExample:
        html || '<div role="checkbox" aria-checked="false"></div>',
    };
  }

  const originalTag = elementMatch[0];

  // Example values for commonly required ARIA attributes.
  const suggestedValues = {
    "aria-checked": "false",
    "aria-selected": "false",
    "aria-expanded": "false",
    "aria-valuemin": "0",
    "aria-valuemax": "100",
    "aria-valuenow": "50",
    "aria-level": "2",
    "aria-controls": "controlled-element-id",
    "aria-activedescendant": "active-element-id",
    "aria-orientation": "horizontal",
  };

  let fixedTag = originalTag;
  const addedAttributes = [];

  missingAttributes.forEach(attribute => {
    // Avoid adding duplicate attributes.
    const attributePattern = new RegExp(
      `\\s+${attribute}(?=\\s|=|/?>)`,
      "i"
    );

    if (attributePattern.test(fixedTag)) {
      return;
    }

    const suggestedValue = suggestedValues[attribute];

    // Do not guess values for unsupported attributes.
    if (suggestedValue === undefined) {
      return;
    }

    fixedTag = fixedTag.replace(
      /\s*(\/?>)$/,
      (_, closingTag) =>
        ` ${attribute}="${suggestedValue}"${closingTag}`
    );

    addedAttributes.push(attribute);
  });

  // Preserve the original element content.
  const fixedHtml = html.replace(
    originalTag,
    () => fixedTag
  );

  return {
    recommendation:
      `Review the required ARIA attributes identified by axe-core: ${missingAttributes.join(", ")}. ` +
      (addedAttributes.length > 0
        ? `The suggested example adds: ${addedAttributes.join(", ")}. `
        : "Review the existing attributes and add or correct them manually. ") +
      "The suggested values are examples. Ensure they reflect the actual element state, reference valid element IDs where required, and update dynamically during user interaction. Verify keyboard accessibility as well.",
    codeExample: fixedHtml,
  };
}


    case "label": {
      // Find the original input element.
      const inputMatch = html.match(/<input\b[^>]*>/i);

      if (!inputMatch) {
        return {
          recommendation:
            "This form control needs an accessible label. Add a visible label that clearly describes its purpose.",
          codeExample:
            '<label for="field-id">Field label</label>\n' +
            '<input id="field-id" type="text">',
        };
      }

      const inputHtml = inputMatch[0];

      // Read the existing input type.
      const typeMatch = inputHtml.match(
        /\s+type\s*=\s*(["'])(.*?)\1/i
      );

      // Check whether the input already has an ID.
      const idMatch = inputHtml.match(
        /\s+id\s*=\s*(["'])(.*?)\1/i
      );

      const inputType = typeMatch
        ? typeMatch[2].toLowerCase()
        : "text";

      // Suggest a label based on the input type.
      const labelNames = {
        email: "Email address",
        password: "Password",
        tel: "Phone number",
        search: "Search",
        url: "Website URL",
        number: "Enter number",
        date: "Select date",
      };

      const labelText =
        labelNames[inputType] || "Describe this field";

      // Wrap the original input inside a visible label.
      // This preserves its existing attributes.
      const fixedHtml =
        `<label>\n` +
        `  ${labelText}\n` +
        `  ${inputHtml}\n` +
        `</label>`;

      return {
        recommendation:
          `This ${inputType} input does not have an accessible label. ` +
          "Associate a visible label with the input so users can understand its purpose. " +
          (idMatch
            ? "The existing input ID and other attributes are preserved. "
            : "Wrapping the input inside a label avoids adding a potentially duplicate ID. ") +
          "Review the suggested label and confirm that it matches the actual field purpose.",
        codeExample: fixedHtml,
      };
    }

    case "link-name": {
      // Check whether the link contains an image.
      const imageMatch = html.match(/<img\b[^>]*>/i);

      if (imageMatch) {
        const imageHtml = imageMatch[0];

        // Check whether the image has an empty alt attribute.
        const emptyAlt =
          /\s+alt\s*=\s*(["'])\s*\1/i.test(imageHtml);

        if (emptyAlt) {
          // Find the website name from the link destination.
          const hrefMatch = html.match(
            /<a\b[^>]*\s+href\s*=\s*(["'])(.*?)\1/i
          );

          let suggestedAlt = "Describe the link destination";

          if (hrefMatch) {
            try {
              const websiteUrl = new URL(hrefMatch[2]);

              const hostname = websiteUrl.hostname
                .replace(/^www\./i, "");

              const websiteName = hostname.split(".")[0];

              // Suggest a home-page label only for root URLs.
              if (
                websiteUrl.pathname === "/" &&
                !websiteUrl.search &&
                !websiteUrl.hash &&
                /^[a-z0-9-]+$/i.test(websiteName)
              ) {
                suggestedAlt = `${websiteName} home`;
              }
            } catch (error) {
              // Keep the generic suggestion if URL parsing fails.
            }
          }

          // Replace only the empty alt attribute.
          const fixedImageHtml = imageHtml.replace(
            /(\s+alt\s*=\s*)(["'])\s*\2/i,
            (_, attribute, quote) =>
              `${attribute}${quote}${suggestedAlt}${quote}`
          );

          const fixedHtml = html.replace(
            imageHtml,
            () => fixedImageHtml
          );

          return {
            recommendation:
              `This image link has an empty alt attribute. Add meaningful alternative text that describes the link's destination. Suggested text: "${suggestedAlt}". Review the wording before applying the fix.`,
            codeExample: fixedHtml,
          };
        }
      }

      return {
        recommendation:
          "This link does not have an accessible name. Add descriptive link text or an appropriate accessible label while preserving its existing destination.",
        codeExample:
          '<a href="/about">Learn more about our services</a>',
      };
    }

    case "button-name": {
      // Find the original button element.
      const buttonMatch = html.match(/<button\b[^>]*>/i);

      if (!buttonMatch) {
        return {
          recommendation:
            "This button needs an accessible name that clearly describes its action.",
          codeExample:
            '<button type="button">Describe action</button>',
        };
      }

      const buttonHtml = buttonMatch[0];

      // Check whether this is a submit button.
      const isSubmitButton =
        /\s+type\s*=\s*(["'])submit\1/i.test(buttonHtml);

      const suggestedLabel = isSubmitButton
        ? "Submit form"
        : "Describe button action";

      // Check for an existing aria-label attribute.
      const hasAriaLabel =
        /\s+aria-label\s*=/i.test(buttonHtml);

      let fixedButtonHtml;

      if (hasAriaLabel) {
        // Update the existing accessible label.
        fixedButtonHtml = buttonHtml.replace(
          /(\s+aria-label\s*=\s*)(["'])(.*?)\2/i,
          (_, attribute, quote) =>
            `${attribute}${quote}${suggestedLabel}${quote}`
        );
      } else {
       
        fixedButtonHtml = buttonHtml.replace(
          /<button\b/i,
          `<button aria-label="${suggestedLabel}"`
        );
      }

    
      const fixedHtml = html.replace(
        buttonHtml,
        () => fixedButtonHtml
      );

      return {
        recommendation:
          "This button does not have an accessible name. Add visible descriptive text or an appropriate aria-label that explains its action. Review the suggested label before applying the fix.",
        codeExample: fixedHtml,
      };
    }

    
case "html-has-lang": {

  const htmlMatch = html.match(/<html\b[^>]*>/i);

  const htmlTag = htmlMatch
    ? htmlMatch[0]
    : "<html>";

  // Check whether a language attribute exists.
  const hasLang =
    /\s+lang\s*=/i.test(htmlTag);

  let fixedHtml;

  if (hasLang) {
    fixedHtml = htmlTag.replace(
      /(\s+lang\s*=\s*)(["'])(.*?)\2/i,
      (_, attribute, quote) =>
        `${attribute}${quote}en${quote}`
    );
  } else {
    fixedHtml = htmlTag.replace(
      /<html\b/i,
      '<html lang="en"'
    );
  }

  return {
    recommendation:
      "The HTML element needs a valid language attribute. The example uses 'en' for English. Replace it with the correct language code if the page uses another language. This helps screen readers pronounce content correctly.",
    codeExample: fixedHtml,
  };
}


    
case "document-title": {
 
  const titleMatch = html.match(
    /<title\b[^>]*>[\s\S]*?<\/title>/i
  );

  const suggestedTitle = "Describe the page purpose";

  let fixedHtml;

  if (titleMatch) {
  
    fixedHtml = titleMatch[0].replace(
      /(<title\b[^>]*>)[\s\S]*?(<\/title>)/i,
      (_, openingTag, closingTag) =>
        `${openingTag}${suggestedTitle}${closingTag}`
    );
  } else {
    
    fixedHtml = `<title>${suggestedTitle}</title>`;
  }

  return {
    recommendation:
      "This page needs a meaningful document title. Add or update the title element inside the document head. Replace the suggested placeholder with a title that accurately describes the page content.",
    codeExample: fixedHtml,
  };
}


    case "frame-title":
      return {
        recommendation:
          "This iframe needs a descriptive title so users can understand its purpose.",
        codeExample:
          '<iframe src="https://example.com" title="Example website"></iframe>',
      };

    
case "heading-order": {
  
  const headingMatch = html.match(
    /<h([1-6])\b[^>]*>/i
  );

  if (!headingMatch) {
    return {
      recommendation:
        "Review the page heading structure and arrange headings in a logical hierarchy without skipping levels.",
      codeExample:
        '<h1>Main heading</h1>\n<h2>Section heading</h2>\n<h3>Subsection heading</h3>',
    };
  }

  const headingLevel = Number(headingMatch[1]);

  // Suggest a possible heading level for review.
  const suggestedLevel = Math.max(1, headingLevel - 1);

  
  const fixedHtml = html
    .replace(
      /<h[1-6]\b/i,
      `<h${suggestedLevel}`
    )
    .replace(
      /<\/h[1-6]\s*>/i,
      `</h${suggestedLevel}>`
    );

  return {
    recommendation:
      `The detected H${headingLevel} heading may interrupt the logical heading hierarchy. Review the preceding headings before changing its level. H${suggestedLevel} is an illustrative suggestion, not a verified correction. Keep the heading structure consistent with the page content.`,
    codeExample: fixedHtml,
  };
}


   
case "empty-heading": {
  // Find the original heading element.
  const headingMatch = html.match(
    /<h([1-6])\b[^>]*>/i
  );

  if (!headingMatch) {
    return {
      recommendation:
        "Add meaningful heading text or remove the empty heading if it is unnecessary.",
      codeExample:
        '<h2>Describe section content</h2>',
    };
  }

  const openingTag = headingMatch[0];
  const headingLevel = headingMatch[1];

  // Preserve the heading level and existing attributes.
  const fixedHtml =
    `${openingTag}Describe section content</h${headingLevel}>`;

  return {
    recommendation:
      `This H${headingLevel} heading has no accessible text. Add meaningful text that describes the section content, or remove the heading if it is unnecessary. Review the suggested text before applying the fix.`,
    codeExample: fixedHtml,
  };
}


    default:
      return {
        recommendation:
          "Review this HTML element and follow the relevant accessibility guidance.",
        codeExample: "",
      };
  }
}

module.exports = { getRemediation };
