const ISSUE_METADATA = {
  "image-alt": {
    priority: "High",
    userGroups: ["B", "C"],
    wcag: ["1.1.1"],
    explanation:
      "Missing alternative text can prevent users from understanding important images."
  },

  "aria-required-attr": {
    priority: "High",
    userGroups: ["B"],
    wcag: ["4.1.2"],
    explanation:
      "Some ARIA roles require specific attributes to communicate their state or properties. Missing these attributes can prevent screen reader users from understanding interactive elements."
  },

  "color-contrast": {
    priority: "High",
    userGroups: ["LV"],
    wcag: ["1.4.3"],
    explanation:
      "Insufficient contrast between text and its background can make content difficult to read, especially for users with low vision."
  },

  "label": {
    priority: "High",
    userGroups: ["B", "M", "C"],
    wcag: ["4.1.2"],
    explanation:
      "Missing accessible labels can make form fields difficult to identify."
  },

  "link-name": {
    priority: "High",
    userGroups: ["B", "M"],
    wcag: ["2.4.4", "4.1.2"],
    explanation:
      "Links without accessible names can make their purpose unclear."
  },

  "button-name": {
    priority: "High",
    userGroups: ["B", "M"],
    wcag: ["4.1.2"],
    explanation:
      "Buttons without accessible names can make their purpose unclear."
  },

  "html-has-lang": {
    priority: "Medium",
    userGroups: ["B", "C"],
    wcag: ["3.1.1"],
    explanation:
      "Missing page language information can affect how assistive technologies interpret content."
  },

  "document-title": {
    priority: "Medium",
    userGroups: ["B", "C"],
    wcag: ["2.4.2"],
    explanation:
      "A missing page title can make it difficult to identify the page."
  },

  "frame-title": {
    priority: "Medium",
    userGroups: ["B", "M"],
    wcag: ["2.4.1", "4.1.2"],
    explanation:
      "Frames without descriptive titles can be difficult to identify and navigate."
  },

  "heading-order": {
    priority: "Low",
    userGroups: ["B", "C"],
    wcag: [],
    explanation:
      "Incorrect heading order can make page structure more difficult to understand."
  },

  "empty-heading": {
    priority: "Low",
    userGroups: ["B"],
    wcag: [],
    explanation:
      "Empty headings can create confusing navigation for screen reader users."
  }
};

module.exports = { ISSUE_METADATA };