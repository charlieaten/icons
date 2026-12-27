import * as React from 'react'
export const Bookmark = ({
  size = 24,
  color = 'currentColor'
}) => /*#__PURE__*/React.createElement("svg", {
  xmlns: "http://www.w3.org/2000/svg",
  viewBox: "0 0 24 24",
  width: size,
  height: size,
  color: color,
  "aria-hidden": "true"
}, /*#__PURE__*/React.createElement("path", {
  fill: "currentColor",
  d: "M5 2h14v20l-7-5-7 5Z"
}));
export const Heart = ({
  size = 24,
  color = 'currentColor'
}) => /*#__PURE__*/React.createElement("svg", {
  xmlns: "http://www.w3.org/2000/svg",
  viewBox: "0 0 24 24",
  width: size,
  height: size,
  color: color,
  "aria-hidden": "true"
}, /*#__PURE__*/React.createElement("path", {
  fill: "currentColor",
  d: "M12 21 3 12C-3 5 6 -1 12 5C18 -1 27 5 21 12Z"
}));
