async function loadDitaProcedure() {
  const root = document.getElementById("manual-root");

  try {
    const response = await fetch("procedure.dita");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} — Could not find procedure.dita`);
    }

    const xmlText = await response.text();
    const parser = new DOMParser();
    const xml = parser.parseFromString(xmlText, "application/xml");

    // Check for XML syntax errors
    const parseError = xml.querySelector("parsererror");
    if (parseError) {
      throw new Error("XML Parsing Error: " + parseError.textContent);
    }

    // 1. Header (<title> and <shortdesc>)
    const title = xml.querySelector("task > title")?.textContent || "";
    const shortdesc = xml.querySelector("shortdesc")?.textContent || "";

    let html = `
      <header class="doc-header">
        <span class="badge">BMW E92 • REAR BRAKE SYSTEM</span>
        <h1>${title}</h1>
        <p class="shortdesc">${shortdesc}</p>
      </header>
    `;

    // Helper to recursively convert nested DITA tags into HTML
    function renderNodes(parent) {
      let out = "";
      parent.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          out += node.textContent;
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          const tag = node.tagName.toLowerCase();
          if (tag === "p") {
            out += `<p>${renderNodes(node)}</p>`;
          } else if (tag === "b") {
            out += `<strong>${renderNodes(node)}</strong>`;
          } else if (tag === "ul") {
            out += `<ul>${renderNodes(node)}</ul>`;
          } else if (tag === "ol") {
            out += `<ol>${renderNodes(node)}</ol>`;
          } else if (tag === "li") {
            out += `<li>${renderNodes(node)}</li>`;
          } else if (tag === "image") {
            const src = node.getAttribute("href");
            out += `<figure class="step-media"><img src="${src}" alt="Service diagram" loading="lazy" /></figure>`;
          } else if (tag === "xref") {
            const href = node.getAttribute("href");
            out += `<a href="#${href}" class="dita-xref">${renderNodes(node)}</a>`;
          } else if (tag === "note") {
            const type = node.getAttribute("type") || "note";
            out += `<div class="callout callout-${type}"><span class="callout-label">${type.toUpperCase()}</span>${renderNodes(node)}</div>`;
          } else {
            out += renderNodes(node);
          }
        }
      });
      return out;
    }

    // 2. Prerequisites & Context
    const prereq = xml.querySelector("prereq");
    if (prereq) {
      html += `<section class="card prereq-card"><h2>Prerequisites &amp; Special Tools</h2>${renderNodes(prereq)}</section>`;
    }

    const context = xml.querySelector("context");
    if (context) {
      html += `<section class="card context-card">${renderNodes(context)}</section>`;
    }

    // 3. Steps & Substeps
    const steps = xml.querySelectorAll("steps > step");
    html += `<section class="steps-section"><h2>Service Procedure</h2>`;
    steps.forEach((step, idx) => {
      const cmd = step.querySelector(":scope > cmd");
      const info = step.querySelector(":scope > info");
      const substeps = step.querySelectorAll(":scope > substeps > substep");

      let subHtml = "";
      if (substeps.length) {
        subHtml += `<ol class="substeps-list" type="a">`;
        substeps.forEach((sub) => {
          const subCmd = sub.querySelector(":scope > cmd");
          const subInfo = sub.querySelector(":scope > info");
          subHtml += `
            <li class="substep-item">
              <div class="cmd">${subCmd ? renderNodes(subCmd) : ""}</div>
              ${subInfo ? `<div class="info">${renderNodes(subInfo)}</div>` : ""}
            </li>`;
        });
        subHtml += `</ol>`;
      }

      html += `
        <article class="step-card">
          <div class="step-header">
            <span class="step-num">Step ${idx + 1}</span>
            <h3 class="cmd">${cmd ? renderNodes(cmd) : ""}</h3>
          </div>
          ${info ? `<div class="info">${renderNodes(info)}</div>` : ""}
          ${subHtml}
        </article>
      `;
    });
    html += `</section>`;

    // 4. Result
    const result = xml.querySelector("result");
    if (result) {
      html += `<section class="card result-card"><h2>Post-Service Verification</h2>${renderNodes(result)}</section>`;
    }

    root.innerHTML = html;

    // 5. GSAP Entrance Animation
    if (window.gsap) {
      gsap.from(".doc-header, .card, .step-card", {
        y: 18,
        opacity: 0,
        duration: 0.45,
        stagger: 0.08,
        ease: "power2.out"
      });
    }
  } catch (err) {
    root.innerHTML = `<p style="color:red; font-weight:bold;">Error: ${err.message}</p>`;
  }
}

loadDitaProcedure();
