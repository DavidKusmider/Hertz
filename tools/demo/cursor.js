// Runs inside the filmed page: a cursor that can be seen, and a ripple at each click.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const place = () => JSON.parse(sessionStorage.getItem("demo-cursor") ?? "[640,400]");
  const arrow = document.createElementNS(NS, "svg");
  arrow.setAttribute("viewBox", "0 0 24 24");
  const path = document.createElementNS(NS, "path");
  path.setAttribute("d", "M4 2l15 11-6.6 1.2L8.8 21z");
  path.setAttribute("fill", "#fff");
  path.setAttribute("stroke", "#1b0d2c");
  path.setAttribute("stroke-width", "1.8");
  path.setAttribute("stroke-linejoin", "round");
  arrow.append(path);
  Object.assign(arrow.style, { position: "fixed", left: "-5px", top: "-3px", width: "32px", height: "32px", zIndex: "2147483647", pointerEvents: "none", filter: "drop-shadow(0 2px 3px rgb(0 0 0 / .4))" });
  const move = ([x, y]) => { arrow.style.transform = `translate(${x}px, ${y}px)`; };
  addEventListener("mousemove", ({ clientX, clientY }) => {
    move([clientX, clientY]);
    sessionStorage.setItem("demo-cursor", JSON.stringify([clientX, clientY]));
  }, true);
  addEventListener("mousedown", ({ clientX, clientY }) => {
    const ring = document.createElement("span");
    Object.assign(ring.style, { position: "fixed", left: `${clientX - 26}px`, top: `${clientY - 26}px`, width: "52px", height: "52px", border: "5px solid #ff5ca0", borderRadius: "50%", zIndex: "2147483646", pointerEvents: "none" });
    document.documentElement.append(ring);
    ring.animate([{ transform: "scale(.2)", opacity: 1 }, { transform: "scale(1.25)", opacity: 0 }], { duration: 550, easing: "ease-out" }).onfinish = () => ring.remove();
  }, true);
  // After React has read the page: it must not find an element that it does not know.
  addEventListener("load", () => setInterval(() => {
    if (arrow.isConnected) return;
    move(place());
    document.documentElement.append(arrow);
  }, 50));
})();
