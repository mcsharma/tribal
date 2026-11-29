// The circle the viewer last opened, remembered in a cookie so `/` can send
// them back to it. Written in the browser (components/circle/RememberCircle)
// and read on the server (app/page.tsx). Not a secret: the server still
// checks membership before using it.
export const LAST_CIRCLE_COOKIE = 'tribal_last_circle'
