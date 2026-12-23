/** The logo and progress line. Also rendered into the page's HTML, so it shows before any script has run. */
export default function LoadingMark() {
  return <><div className="intro-mark">RSX<div className="intro-fill"><span>RSX</span></div></div><div className="intro-line"><i /><b /></div></>;
}
