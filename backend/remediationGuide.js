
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

// Check for possible decorative image indicators.
const isPossiblyDecorative =
  /\s+role\s*=\s*["'](?:presentation|none)["']/i.test(imageHtml) ||
  /\s+aria-hidden\s*=\s*["']true["']/i.test(imageHtml);

if (isLinkedImage) {
  recommendation =
    "This image is inside a link and is missing alternative text. If the image provides the link's accessible name, describe the link destination or action. Check whether the link already has another accessible name.";

  suggestedAlt = "Describe the link destination";

} else if (isPossiblyDecorative) {
  recommendation =
    "The image attributes suggest that this image may be decorative. If it provides no meaningful information and is not needed to identify an interactive element, use an empty alt attribute. Otherwise, provide meaningful alternative text.";

  suggestedAlt = "";
}

      // Add the missing alt attribute without changing the original image attributes.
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
    (suggestedAlt === ""
      ? " Confirm the image's decorative purpose before applying this fix."
      : " The suggested alternative text is a placeholder. Review it before applying the fix."),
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
  const linkMatch = html.match(/<a\b[^>]*>/i);

  if (!linkMatch) {
    return {
      recommendation:
        "Add a meaningful accessible name that describes the link destination.",
      codeExample:
        '<a href="destination">Describe the destination</a>',
    };
  }

  const linkHtml = linkMatch[0];
  const imageMatch = html.match(/<img\b[^>]*>/i);

  // Check whether the link removes keyboard focus.
const removesFocus =
  /\s+onfocus\s*=\s*(["'])[^"']*\bblur\s*\(/i.test(linkHtml);

const keyboardWarning = removesFocus
  ? " This link contains an onfocus handler that removes focus. Review and remove this behaviour if it prevents keyboard navigation. Ensure the link has a visible keyboard focus indicator."
  : "";

  let suggestedLabel = "Describe the link destination";

  // Read the original link destination.
  const hrefMatch = linkHtml.match(
    /\s+href\s*=\s*(["'])(.*?)\1/i
  );

  const href = hrefMatch?.[2] || "";

  // Suggest labels for recognisable page destinations.
  if (/(^|[/='"])home(?:\.html)?(?:[/#?'";]|$)/i.test(href)) {
    suggestedLabel = "Home";
  } else if (/(^|[/='"])contact(?:\.html)?(?:[/#?'";]|$)/i.test(href)) {
    suggestedLabel = "Contact";
  } else if (/(^|[/='"])about(?:\.html)?(?:[/#?'";]|$)/i.test(href)) {
    suggestedLabel = "About";
  }

  // Identify links pointing to a website home page.
  try {
    const destination = new URL(href);

    if (
      ["http:", "https:"].includes(destination.protocol) &&
      destination.pathname === "/" &&
      !destination.search &&
      !destination.hash
    ) {
      const websiteName = destination.hostname
        .replace(/^www\./i, "")
        .split(".")[0];

      if (/^[a-z0-9-]+$/i.test(websiteName)) {
        suggestedLabel = `${websiteName} home`;
      }
    }
  } catch {
    // Relative URLs can use the existing suggestion.
  }

  // Handle image links with missing or empty alt text.
  if (imageMatch) {
    const imageHtml = imageMatch[0];

    const hasAlt = /\s+alt\s*=/i.test(imageHtml);

    const emptyAlt =
      /\s+alt\s*=\s*(["'])\s*\1/i.test(imageHtml);

    let fixedImageHtml = imageHtml;

    if (!hasAlt) {
      fixedImageHtml = imageHtml.replace(
        /<img\b/i,
        `<img alt="${suggestedLabel}"`
      );
    } else if (emptyAlt) {
      fixedImageHtml = imageHtml.replace(
        /(\s+alt\s*=\s*)(["'])\s*\2/i,
        (_, attribute, quote) =>
          `${attribute}${quote}${suggestedLabel}${quote}`
      );
    }

    if (!hasAlt || emptyAlt) {
      return {
        recommendation:
  "This image link has missing or empty alternative text. Add meaningful alternative text that describes the link destination. The original link destination and image attributes are preserved. Review the suggested wording before applying the fix." +
  keyboardWarning,
        codeExample: html.replace(
          imageHtml,
          () => fixedImageHtml
        ),
      };
    }
  }

  // Handle other links without accessible names.
  const hasAriaLabel = /\s+aria-label\s*=/i.test(linkHtml);

  let fixedLinkHtml;

  if (hasAriaLabel) {
    fixedLinkHtml = linkHtml.replace(
      /(\s+aria-label\s*=\s*)(["'])(.*?)\2/i,
      (_, attribute, quote) =>
        `${attribute}${quote}${suggestedLabel}${quote}`
    );
  } else {
    fixedLinkHtml = linkHtml.replace(
      /<a\b/i,
      `<a aria-label="${suggestedLabel}"`
    );
  }

  return {
    recommendation:
  "Add descriptive link text or an appropriate accessible label that explains the link destination. Preserve the original destination and review the suggested label before applying the fix." +
  keyboardWarning,
    codeExample: html.replace(
      linkHtml,
      () => fixedLinkHtml
    ),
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


  case "frame-title": {
  const frameMatch = html.match(
    /<(?:iframe|frame)\b[^>]*>/i
  );

  if (!frameMatch) {
    return {
      recommendation:
        "Add a descriptive title that explains the purpose of the embedded content.",
      codeExample:
        '<iframe src="example.html" title="Describe embedded content"></iframe>',
    };
  }

  const frameHtml = frameMatch[0];

  // Read the embedded content URL.
  const srcMatch = frameHtml.match(
    /\s+src\s*=\s*(["'])(.*?)\1/i
  );

  const src = srcMatch?.[2] || "";

  let suggestedTitle = "Describe embedded content";

  // Suggest titles for common embedded content.
  try {
    const hostname = new URL(src).hostname.toLowerCase();

    if (
      hostname === "youtube.com" ||
      hostname.endsWith(".youtube.com") ||
      hostname === "youtube-nocookie.com" ||
      hostname.endsWith(".youtube-nocookie.com")
    ) {
      suggestedTitle = "YouTube video";
    } else if (
      hostname === "vimeo.com" ||
      hostname.endsWith(".vimeo.com")
    ) {
      suggestedTitle = "Vimeo video";
    } else if (
      hostname === "maps.google.com" ||
      (
        hostname === "www.google.com" &&
        new URL(src).pathname.startsWith("/maps")
      )
    ) {
      suggestedTitle = "Google Maps location";
    }
  } catch {
    // Use the generic title for unrecognised URLs.
  }

  const hasTitle = /\s+title\s*=/i.test(frameHtml);

  let fixedFrameHtml;

  if (hasTitle) {
    fixedFrameHtml = frameHtml.replace(
      /(\s+title\s*=\s*)(["'])(.*?)\2/i,
      (_, attribute, quote) =>
        `${attribute}${quote}${suggestedTitle}${quote}`
    );
  } else {
    fixedFrameHtml = frameHtml.replace(
      /<(iframe|frame)\b/i,
      (_, tagName) =>
        `<${tagName} title="${suggestedTitle}"`
    );
  }

  return {
    recommendation:
      "Add a descriptive title that explains the purpose of the embedded content. The original source and other attributes are preserved. Review the suggested title and make it specific to the actual content.",
    codeExample: html.replace(
      frameHtml,
      () => fixedFrameHtml
    ),
  };
}

    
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
  const headingMatch = html.match(
    /<h([1-6])\b[^>]*>/i
  );

  if (!headingMatch) {
    return {
      recommendation:
        "Add meaningful heading text or remove the heading if it is unnecessary.",
      codeExample:
        '<h2>Describe section content</h2>',
    };
  }

  const headingLevel = headingMatch[1];

  const closingTagPattern = new RegExp(
    `</h${headingLevel}\\s*>`,
    "i"
  );

  // Add meaningful text without removing existing children.
  const fixedHtml = closingTagPattern.test(html)
    ? html.replace(
        closingTagPattern,
        `Describe section content</h${headingLevel}>`
      )
    : `${headingMatch[0]}Describe section content</h${headingLevel}>`;

  return {
    recommendation:
      `This H${headingLevel} heading has no accessible text. Add meaningful text that describes the section content, or remove the heading if it is unnecessary. Preserve useful existing child elements and check whether any attributes hide the heading from assistive technologies. Review the suggested text before applying the fix.`,
    codeExample: fixedHtml,
  };
}
case "color-contrast": {
  const failureSummary = node?.failureSummary || "";

  // Read the detected colours from axe-core feedback.
  const foregroundMatch = failureSummary.match(
    /foreground color:\s*(#[0-9a-f]{3,8})/i
  );

  const backgroundMatch = failureSummary.match(
    /background color:\s*(#[0-9a-f]{3,8})/i
  );

  // Read the current and required contrast ratios.
  const contrastMatch = failureSummary.match(
    /insufficient color contrast(?: ratio)? of\s+([\d.]+)/i
  );

  const expectedMatch = failureSummary.match(
    /expected contrast ratio of\s+([\d.]+):1/i
  );

  const foreground = foregroundMatch?.[1];
  const background = backgroundMatch?.[1];
  const contrastRatio = contrastMatch?.[1];
  const expectedRatio = expectedMatch?.[1];

  let recommendation =
    "Increase the contrast between the text and its background to improve readability for users with low vision.";

  if (foreground && background) {
    recommendation +=
      ` The detected text colour is ${foreground} and the background colour is ${background}.`;
  }

 if (contrastRatio) {
  recommendation +=
    ` The reported contrast ratio is approximately ${contrastRatio}:1.`;
}

if (
  contrastRatio &&
  expectedRatio &&
  Number(contrastRatio) >= Number(expectedRatio)
) {
  recommendation +=
    " Axe-core detected insufficient contrast even though the displayed ratio appears to meet the threshold. This may be due to rounding. Verify the exact contrast ratio before applying the fix.";
}

  if (expectedRatio) {
    recommendation +=
      ` The required contrast ratio is ${expectedRatio}:1.`;
  } else {
    recommendation +=
      " WCAG requires at least 4.5:1 for normal text and 3:1 for large text.";
  }

  recommendation +=
    " Review the suggested colours and verify the contrast against the actual rendered background before applying the fix.";

  // Provide an illustrative high-contrast colour combination.
  const codeExample =
    "/* Example CSS for the affected element */\n" +
    "color: #1f2937;\n" +
    "background-color: #ffffff;";

  return {
    recommendation,
    codeExample,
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
