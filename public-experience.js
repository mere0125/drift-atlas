(() => {
  "use strict";

  const STORAGE_KEY = "drift-atlas-last-position-v1";
  const PAIR_COLORS = ["#efd19b", "#89dfd1"];
  const JOURNEYS = [
    { id: "300534061651020", title: "From May to October", copy: "Follow this route across the region, then see NOAA’s recorded end status." },
    { id: "300234061193830", title: "A full year of positions", copy: "A position every six hours throughout 2024. The sea-anchor status changes in July." },
    { id: "300534061754860", title: "Starting at 47°N", copy: "Begin farther north and follow the positions recorded through December." },
  ];

  window.createArchiveExperience = function (api) {
    const { state, applySearch, openJourney, updateJourney, stopJourney,
      formatUtc, formatCoordinate, haversineKm, drogueStatus,
      splitAtGaps } = api;
    const $ = (selector) => document.querySelector(selector);
    const journeys = $("#journeys-dialog");
    const comparison = $("#comparison-dialog");
    const share = $("#share-dialog");
    const actions = $(".journey-actions");
    let common = [], pair = [], pairIndex = 0, pairTimer = null;
    let pairProjection, storeTimer, restoring = false, pairSelectionNote = "";

    function pauseForDialog(dialog) {
      stopJourney();
      actions.open = false;
      if (!dialog.open) dialog.showModal();
    }

    [journeys, comparison, share].forEach((dialog) => {
      dialog.querySelector("[data-close-archive]").addEventListener("click", () => dialog.close());
      dialog.addEventListener("click", (event) => {
        if (event.target !== dialog) return;
        const r = dialog.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right ||
            event.clientY < r.top || event.clientY > r.bottom) dialog.close();
      });
    });
    document.addEventListener("click", (event) => {
      if (actions.open && !actions.contains(event.target)) actions.open = false;
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && actions.open) {
        actions.open = false;
        actions.querySelector("summary").focus();
      }
    });

    function parseLink(value) {
      try {
        const params = new URLSearchParams(new URL(value, location.href).hash.slice(1));
        if (!params.has("drifter")) return null;
        const id = params.get("drifter");
        const month = Number(params.get("month")) - 1;
        const center = [Number(params.get("lon")), Number(params.get("lat"))];
        const radiusKm = Number(params.get("radius"));
        const rows = state.byId.get(id);
        const index = rows?.findIndex(row => row.time.toISOString() === params.get("at"));
        if (!rows || index < 0 || !params.has("month") || !params.has("lon") ||
            !params.has("lat") || !params.has("radius") ||
            !Number.isInteger(month) || month < 0 || month > 11 ||
            !center.every(Number.isFinite) || center[0] < -75 || center[0] > -40 ||
            center[1] < 30 || center[1] > 50 || !Number.isFinite(radiusKm) ||
            radiusKm < 50 || radiusKm > 500 || !Number.isInteger(radiusKm) || radiusKm % 10 !== 0) return null;
        return { id, month, center, radiusKm, index,
          view: params.get("view") === "above" ? "above" : "surface" };
      } catch { return null; }
    }

    function positionLink() {
      const row = state.byId.get(state.journeyId)?.[state.journeyIndex];
      if (!row) return null;
      const url = new URL(location.pathname, location.origin);
      url.hash = new URLSearchParams({
        drifter: row.id, at: row.time.toISOString(), month: String(state.month + 1),
        lon: String(state.journeyCenter[0]), lat: String(state.journeyCenter[1]),
        radius: String(state.journeyRadiusKm),
        view: $("#view-above").getAttribute("aria-pressed") === "true" ? "above" : "surface",
      }).toString();
      return url.href;
    }

    function openLink(value) {
      const selected = parseLink(value);
      if (!selected) return false;
      restoring = true;
      window.dispatchEvent(new CustomEvent("drift:opening-skip"));
      applySearch(selected);
      if (!state.matches.some(match => match.id === selected.id)) { restoring = false; return false; }
      openJourney(selected.id, { autoplay: false });
      updateJourney(selected.index);
      window.driftInitialView = selected.view;
      const viewButton = $(selected.view === "above" ? "#view-above" : "#view-surface");
      if (viewButton.getAttribute("aria-pressed") !== "true") viewButton.click();
      restoring = false;
      return true;
    }

    function storedLink() {
      try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
    }
    function savePosition() {
      clearTimeout(storeTimer);
      storeTimer = setTimeout(() => {
        const value = positionLink();
        if (value) {
          try { localStorage.setItem(STORAGE_KEY, value); } catch { /* Storage is optional. */ }
          if (new URLSearchParams(location.hash.slice(1)).has("drifter")) history.replaceState(null, "", value);
        }
      }, 200);
    }

    function drawRouteStamp(svg, rows) {
      const lon = d3.extent(rows, row => row.longitude);
      const lat = d3.extent(rows, row => -Math.log(Math.tan(Math.PI / 4 + row.latitude * Math.PI / 360)) * 180 / Math.PI);
      const scale = 102 / Math.max(lon[1] - lon[0], lat[1] - lat[0], 0.01);
      const x = row => 60 + (row.longitude - (lon[0] + lon[1]) / 2) * scale;
      const y = row => 60 + (-Math.log(Math.tan(Math.PI / 4 + row.latitude * Math.PI / 360)) * 180 / Math.PI - (lat[0] + lat[1]) / 2) * scale;
      const drawing = d3.select(svg).attr("viewBox", "0 0 120 120");
      drawing.selectAll("path").data(splitAtGaps(rows)).join("path")
        .attr("d", d3.line().x(x).y(y));
      drawing.append("circle").attr("cx", x(rows[0])).attr("cy", y(rows[0])).attr("r", 3);
    }

    for (const item of JOURNEYS) {
      const rows = state.byId.get(item.id);
      if (!rows?.length) continue;
      const button = document.createElement("button");
      button.className = "curated-journey";
      button.type = "button";
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("aria-hidden", "true");
      drawRouteStamp(svg, rows);
      const text = document.createElement("span");
      const title = document.createElement("strong"); title.textContent = item.title;
      const copy = document.createElement("span"); copy.textContent = item.copy;
      const note = document.createElement("small");
      note.textContent = `Drifter ${item.id.slice(-6)} - ${formatUtc(rows[0].time)} to ${formatUtc(rows.at(-1).time)}`;
      text.append(title, copy, note); button.append(svg, text);
      button.addEventListener("click", () => {
        journeys.close();
        const first = rows[0];
        applySearch({month:first.month, center:[first.longitude,first.latitude], radiusKm:180});
        openJourney(item.id);
      });
      $("#curated-journeys").append(button);
    }
    $("#open-journeys").disabled = false;
    $("#open-journeys").addEventListener("click", () => {
      const value = storedLink(), saved = value && parseLink(value);
      const resume = $("#resume-journey");
      resume.hidden = !saved;
      if (saved) resume.textContent = `Continue Drifter ${saved.id.slice(-6)} - ${formatUtc(state.byId.get(saved.id)[saved.index].time)} (saved on this device)`;
      pauseForDialog(journeys);
    });
    $("#resume-journey").addEventListener("click", () => {
      const value = storedLink();
      journeys.close();
      if (value) openLink(value);
    });

    $("#journey-overview").addEventListener("click", () => {
      actions.open = false;
      $("#overview-record").click();
    });
    function updateActions() {
      const rows = state.byId.get(state.journeyId) || [];
      const firstLost = rows.findIndex(row => drogueStatus(row).className === "status-lost");
      const hasBefore = firstLost > 0 && rows.slice(0, firstLost).some(row => drogueStatus(row).className === "status-attached");
      const anchor = $("#anchor-event");
      anchor.hidden = !hasBefore;
      anchor.dataset.index = String(firstLost);
      if (hasBefore) anchor.textContent = `Sea-anchor loss - ${formatUtc(rows[firstLost].drogueLostDate)}`;
    }
    $("#anchor-event").addEventListener("click", () => {
      stopJourney(); actions.open = false;
      updateJourney(Number($("#anchor-event").dataset.index));
      window.dispatchEvent(new CustomEvent("drift:notice", {
        detail: { text: "First included position at or after NOAA’s sea-anchor loss date." },
      }));
    });

    document.querySelectorAll("[data-share-position]").forEach(button => button.addEventListener("click", () => {
      pauseForDialog(share);
      const row = state.byId.get(state.journeyId)[state.journeyIndex];
      $("#share-description").textContent = `Drifter ${row.id.slice(-6)} - ${formatUtc(row.time, true)}. From the 2024 archive.`;
      $("#share-url").value = positionLink();
      $("#share-feedback").textContent = "";
    }));
    $("#copy-journey-link").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText($("#share-url").value);
        $("#share-feedback").textContent = "Link copied.";
      } catch {
        $("#share-url").focus(); $("#share-url").select();
        $("#share-feedback").textContent = "The link is selected. Copy it with your keyboard or touch menu.";
      }
    });

    function sharedPositions(first, second) {
      const byTime = new Map(second.map(row => [+row.time, row]));
      return first.filter(row => byTime.has(+row.time)).map(row => [row, byTime.get(+row.time)]);
    }
    function stopPair() {
      clearInterval(pairTimer); pairTimer = null;
      $("#comparison-play").textContent = "Play both";
      $("#comparison-play").setAttribute("aria-pressed", "false");
    }
    comparison.addEventListener("close", stopPair);
    document.addEventListener("visibilitychange", () => { if (document.hidden) stopPair(); });

    function drawComparison() {
      if (!pair.length) return;
      const svg = d3.select("#comparison-map");
      const width = Math.max(700, Math.round(svg.node().getBoundingClientRect().width));
      const height = window.innerWidth < 550 ? 300 : Math.max(220, Math.round(svg.node().getBoundingClientRect().height));
      const all = pair.flat();
      const west = Math.max(-75, d3.min(all, row => row.longitude)-2);
      const east = Math.min(-40, d3.max(all, row => row.longitude)+2);
      const south = Math.max(30, d3.min(all, row => row.latitude)-1.5);
      const north = Math.min(50, d3.max(all, row => row.latitude)+1.5);
      pairProjection = d3.geoMercator().fitExtent([[50,20],[width-20,height-35]], {
        type:"MultiPoint",coordinates:[[west,south],[east,north]],
      }).clipExtent([[50,20],[width-20,height-35]]);
      svg.attr("viewBox", `0 0 ${width} ${height}`).selectAll("*").remove();
      const geometries = state.land.type === "FeatureCollection"
        ? state.land.features.map(feature => feature.geometry) : [state.land.geometry || state.land];
      const lines = geometries.flatMap(geometry => geometry.type === "MultiPolygon"
        ? geometry.coordinates.flatMap(polygon => polygon) : geometry.type === "Polygon" ? geometry.coordinates : []);
      const path = d3.geoPath(pairProjection);
      svg.append("path").datum(d3.geoGraticule().extent([[-75,30],[-40,50]]).step([5,5])())
        .attr("class", "comparison-grid").attr("d", path);
      svg.append("path").datum({type:"MultiLineString",coordinates:lines})
        .attr("class", "comparison-coast").attr("d", path);
      const line = d3.line().x(row => pairProjection([row.longitude,row.latitude])[0])
        .y(row => pairProjection([row.longitude,row.latitude])[1]);
      pair.forEach((rows,index) => {
        svg.append("g").attr("class", "comparison-full").attr("stroke", PAIR_COLORS[index])
          .selectAll("path").data(splitAtGaps(rows).filter(segment => segment.length > 1))
          .join("path").attr("d", line);
        svg.append("g").attr("class", `comparison-travelled comparison-travelled-${index}`).attr("stroke", PAIR_COLORS[index]);
        svg.append("circle").attr("class", `comparison-marker comparison-marker-${index}`)
          .attr("r", index ? 4 : 7).attr("fill", PAIR_COLORS[index]).append("title");
      });
      const labels = [];
      for (let lon=Math.ceil(west/5)*5;lon<=east;lon+=5) labels.push({point:[lon,south],text:`${-lon}°W`,dx:0,dy:23,anchor:"middle"});
      for (let lat=Math.ceil(south/5)*5;lat<=north;lat+=5) labels.push({point:[west,lat],text:`${lat}°N`,dx:-9,dy:5,anchor:"end"});
      svg.append("g").selectAll("text").data(labels).join("text").attr("class","comparison-coordinate")
        .attr("x", item => pairProjection(item.point)[0]+item.dx)
        .attr("y", item => pairProjection(item.point)[1]+item.dy)
        .attr("text-anchor", item => item.anchor).text(item => item.text);
      updatePair(pairIndex);
    }

    function updatePair(index) {
      if (!common.length) return;
      pairIndex = Math.max(0, Math.min(common.length-1, Number(index)));
      const records = common[pairIndex];
      const time = records[0].time;
      $("#comparison-range").value = String(pairIndex);
      $("#comparison-range").setAttribute("aria-valuetext", formatUtc(time, true));
      $("#comparison-date").textContent = formatUtc(time,true);
      const separation = haversineKm([records[0].longitude,records[0].latitude],[records[1].longitude,records[1].latitude]);
      $("#comparison-separation").textContent = `About ${separation < 10 ? separation.toFixed(1) : Math.round(separation).toLocaleString("en-US")} km apart`;
      const previous = common[pairIndex-1];
      const gap = previous && time - previous[0].time > 43200000;
      $("#comparison-clock-note").textContent = `${common.length.toLocaleString("en-US")} shared six-hour timestamps. ${gap ? "The previous shared timestamp is more than 12 hours earlier; playback skips that gap." : pairSelectionNote || "Move the timeline to compare their positions on another date."}`;
      const svg = d3.select("#comparison-map");
      const line = d3.line().x(row => pairProjection([row.longitude,row.latitude])[0])
        .y(row => pairProjection([row.longitude,row.latitude])[1]);
      records.forEach((row,index) => {
        const [x,y] = pairProjection([row.longitude,row.latitude]);
        svg.select(`.comparison-marker-${index}`).attr("cx",x).attr("cy",y)
          .select("title").text(`Drifter ${row.id.slice(-6)} - ${formatCoordinate([row.longitude,row.latitude])}`);
        svg.select(`.comparison-travelled-${index}`).selectAll("path")
          .data(splitAtGaps(pair[index].filter(item => item.time <= time)).filter(segment => segment.length > 1))
          .join("path").attr("d",line);
      });
      $("#comparison-readout").replaceChildren(...records.map((row,index) => {
        const p=document.createElement("p"), label=document.createElement("strong"), text=document.createElement("span");
        label.style.color=PAIR_COLORS[index]; label.textContent=`Drifter ${row.id.slice(-6)}`;
        text.textContent=`${formatCoordinate([row.longitude,row.latitude])} - ${drogueStatus(row).label}. Water temperature: ${Number.isFinite(row.sst) ? `${row.sst.toFixed(1)} °C` : "unavailable"}.`;
        p.append(label,text); return p;
      }));
      if (pairIndex === common.length-1) stopPair();
    }

    function selectComparison() {
      stopPair();
      pair=[state.byId.get(state.journeyId),state.byId.get($("#comparison-select").value)];
      if (!pair.every(Boolean)) return;
      common=sharedPositions(...pair);
      $("#comparison-content").hidden=!common.length;
      $("#comparison-empty").hidden=!!common.length;
      if (!common.length) return;
      $("#comparison-range").max=String(common.length-1);
      $("#comparison-first").textContent=`First shared - ${formatUtc(common[0][0].time)}`;
      $("#comparison-last").textContent=`Last shared - ${formatUtc(common.at(-1)[0].time)}`;
      $("#comparison-play").disabled=common.length < 2;
      const current=state.byId.get(state.journeyId)[state.journeyIndex].time;
      pairIndex=common.reduce((best,rows,index) => Math.abs(rows[0].time-current)<Math.abs(common[best][0].time-current)?index:best,0);
      pairSelectionNote=+common[pairIndex][0].time===+current ? "" : "There is no paired record at your selected journey time; this comparison opened at the nearest shared timestamp.";
      drawComparison();
    }
    $("#open-comparison").addEventListener("click", () => {
      pauseForDialog(comparison);
      const rows=state.byId.get(state.journeyId), times=new Set(rows.map(row => +row.time));
      const candidates=state.matches.filter(match => match.id !== state.journeyId && state.byId.get(match.id).some(row => times.has(+row.time)));
      $("#comparison-primary").textContent=`Drifter ${state.journeyId.slice(-6)}`;
      $("#comparison-select").replaceChildren(...candidates.map(match => {
        const option=document.createElement("option"); option.value=match.id; option.textContent=`Drifter ${match.id.slice(-6)}`; return option;
      }));
      const month=new Intl.DateTimeFormat("en-US",{month:"long",timeZone:"UTC"}).format(new Date(Date.UTC(2024,state.month,1)));
      $("#comparison-scope").textContent=`Both have recorded positions within ${state.journeyRadiusKm} km of your selected place in ${month} 2024.`;
      $("#comparison-select").disabled=!candidates.length;
      $("#comparison-content").hidden=!candidates.length;
      $("#comparison-empty").hidden=!!candidates.length;
      if(candidates.length) selectComparison();
    });
    $("#compare-ending").addEventListener("click",()=>$("#open-comparison").click());
    $("#comparison-select").addEventListener("change",selectComparison);
    $("#comparison-first").addEventListener("click",()=>{stopPair();updatePair(0);});
    $("#comparison-last").addEventListener("click",()=>{stopPair();updatePair(common.length-1);});
    $("#comparison-range").addEventListener("input",event=>{stopPair();updatePair(event.target.value);});
    $("#comparison-play").addEventListener("click",()=>{
      if(pairTimer){stopPair();return;}
      if(pairIndex===common.length-1) updatePair(0);
      $("#comparison-play").textContent="Pause both";
      $("#comparison-play").setAttribute("aria-pressed","true");
      pairTimer=setInterval(()=>updatePair(pairIndex+1),450);
    });
    let resizeTimer;
    window.addEventListener("resize",()=>{
      clearTimeout(resizeTimer);
      resizeTimer=setTimeout(()=>{if(comparison.open) drawComparison();},150);
    });
    window.addEventListener("drift:position",()=>{ updateActions();savePosition(); });
    window.addEventListener("drift:home",()=>{
      if (!restoring && new URLSearchParams(location.hash.slice(1)).has("drifter")) {
        const url = new URL(location.href); url.hash = ""; history.replaceState(null,"",url.href);
      }
    });
    window.addEventListener("hashchange",()=>{
      if(new URLSearchParams(location.hash.slice(1)).has("drifter")) restore();
    });
    function restore() {
      if(!new URLSearchParams(location.hash.slice(1)).has("drifter")) return;
      if(!openLink(location.href)) {
        window.dispatchEvent(new CustomEvent("drift:opening-skip"));
        window.dispatchEvent(new CustomEvent("drift:notice",{detail:{text:"That shared position is not available in this archive. Choose a place to begin."}}));
      }
    }
    return { restore };
  };
})();
