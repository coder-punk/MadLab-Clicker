import { useState, useEffect, useCallback, useRef } from "react";

const TW = 52, TH = 26; // tile width/height for iso projection

function iso(gx, gy, gz = 0) {
  return { x: (gx - gy) * TW / 2, y: (gx + gy) * TH / 2 - gz * TH };
}

function shade(hex, amt) {
  let r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
  r=Math.max(0,Math.min(255,r+amt)); g=Math.max(0,Math.min(255,g+amt)); b=Math.max(0,Math.min(255,b+amt));
  return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
}

// Convert polygon point array to SVG points string, offset by (ox,oy)
function pts(arr, ox=0, oy=0) {
  return arr.map(([x,y])=>`${x+ox},${y+oy}`).join(" ");
}

// Get the 4 corners of a flat iso tile face at height gz
function tileCorners(gx,gy,gz,gw=1,gd=1) {
  const tl=iso(gx,    gy,    gz);
  const tr=iso(gx+gw, gy,    gz);
  const br=iso(gx+gw, gy+gd, gz);
  const bl=iso(gx,    gy+gd, gz);
  return [tl,tr,br,bl];
}

// ─── RICH BUILDING DRAWERS ────────────────────────────────────────────────────
// Each returns array of {points, fill, stroke, strokeW, opacity, filter}
// drawn in order (painter's algo already handled by z-depth)

function drawBuilding(id, tier, ox, oy) {
  const shapes = [];
  const add = (pointArr, fill, options={}) => {
    shapes.push({ pts: pts(pointArr, ox, oy), fill, ...options });
  };

  // Helper: iso box faces
  const box = (gx,gy,gz, gw,gd,gh, topC, leftC, rightC, glowC) => {
    const T = tileCorners(gx,gy,gz+gh,gw,gd).map(p=>[p.x,p.y]);
    const L = [iso(gx,gy+gd,gz+gh),iso(gx+gw,gy+gd,gz+gh),iso(gx+gw,gy+gd,gz),iso(gx,gy+gd,gz)].map(p=>[p.x,p.y]);
    const R = [iso(gx+gw,gy,gz+gh),iso(gx+gw,gy+gd,gz+gh),iso(gx+gw,gy+gd,gz),iso(gx+gw,gy,gz)].map(p=>[p.x,p.y]);
    add(T, topC, { stroke:"#020a04", strokeW:0.6, glow: glowC });
    add(L, leftC, { stroke:"#020a04", strokeW:0.6 });
    add(R, rightC, { stroke:"#020a04", strokeW:0.6 });
  };

  // Helper: window on left face
  const winL = (gx,gy,gz, wx,wy,ww,wh, col) => {
    const p1=iso(gx,gy+wy,gz+wh); const p2=iso(gx,gy+wy+ww,gz+wh);
    const p3=iso(gx,gy+wy+ww,gz); const p4=iso(gx,gy+wy,gz);
    add([[p1.x,p1.y],[p2.x,p2.y],[p3.x,p3.y],[p4.x,p4.y]], col, {stroke:"#000",strokeW:0.4});
  };
  const winR = (gx,gy,gz, wx,wy,ww,wh, col) => {
    const p1=iso(gx+wx,   gy,gz+wh); const p2=iso(gx+wx+ww,gy,gz+wh);
    const p3=iso(gx+wx+ww,gy,gz);    const p4=iso(gx+wx,   gy,gz);
    add([[p1.x,p1.y],[p2.x,p2.y],[p3.x,p3.y],[p4.x,p4.y]], col, {stroke:"#000",strokeW:0.4});
  };

  // ── BUILDING DESIGNS ──────────────────────────────────────────────────────

  if (id === "flask") {
    if (tier === 0) {
      // Small chemical shack
      box(0,0,0, 1,1,2, "#1a4a1a","#0d2d0d","#163a16");
      winL(0,0,1, 0,0.2,0.4,0.5, "#44ff88aa");
      winR(0,0,1, 0.3,0,0.4,0.5, "#44ff88aa");
      // little chimney
      box(0.6,0.3,2, 0.2,0.2,0.6, "#112211","#0a180a","#0e1e0e");
      // roof ridge
      const ridge = [iso(0,0,2),iso(0.5,0,2.4),iso(1,0,2),iso(1,1,2),iso(0.5,1,2.4),iso(0,1,2)];
      add(ridge.map(p=>[p.x,p.y]), "#1f5c1f", {stroke:"#0d2d0d",strokeW:0.5});
    }
    if (tier === 1) {
      // Medium lab building with dome
      box(0,0,0, 1,1,3, "#1a5a1a","#0d3a0d","#164a16");
      winL(0,0,1, 0,0.15,0.45,0.6, "#44ff8899"); winL(0,0,2, 0,0.15,0.45,0.6, "#44ff8899");
      winR(0,0,1, 0.2,0,0.45,0.6, "#44ff8899"); winR(0,0,2, 0.2,0,0.45,0.6, "#44ff8899");
      // dome top
      box(0.2,0.2,3, 0.6,0.6,0.3, "#22aa44","#145c28","#1a7a32", "#00ff64");
      box(0.3,0.3,3.3, 0.4,0.4,0.3, "#33dd55","#1a6e2f","#22993f", "#44ff88");
      // antenna
      box(0.45,0.45,3.6, 0.1,0.1,0.8, "#55ff88","#22cc44","#33ee55", "#00ff64");
    }
    if (tier === 2) {
      // Tall flask tower with observatory dome
      box(0,0,0, 1,1,2, "#224422","#142c14","#1c3c1c");
      box(0.1,0.1,2, 0.8,0.8,3, "#1a6a1a","#0d4a0d","#165816");
      winL(0.1,0,1.5, 0,0.15,0.4,0.6, "#66ffaa99"); winL(0.1,0,2.5, 0,0.15,0.4,0.6, "#66ffaa99"); winL(0.1,0,3.5, 0,0.15,0.4,0.6, "#66ffaa99");
      winR(0.1,0,1.5, 0.2,0,0.4,0.6, "#66ffaa99"); winR(0.1,0,2.5, 0.2,0,0.4,0.6, "#66ffaa99"); winR(0.1,0,3.5, 0.2,0,0.4,0.6, "#66ffaa99");
      // big dome
      box(0.15,0.15,5, 0.7,0.7,0.5, "#33cc55","#1a7030","#22993f","#00ff64");
      box(0.25,0.25,5.5, 0.5,0.5,0.4, "#44ee66","#228838","#2eaa48","#44ff88");
      box(0.35,0.35,5.9, 0.3,0.3,0.3, "#66ff88","#2daa44","#3dcc55","#88ffaa");
      // ring detail
      box(0.1,0.1,4.9, 0.8,0.8,0.15, "#22aa44","#145c28","#1a7a32");
      // antenna spire
      box(0.44,0.44,6.2, 0.12,0.12,1.2, "#88ffcc","#33bb66","#44dd77","#00ffaa");
      box(0.46,0.46,7.4, 0.08,0.08,0.2, "#aaffd0","#55cc88","#66ee99","#88ffcc");
    }
  }

  if (id === "micro") {
    if (tier === 0) {
      // Thin tower with lens cap
      box(0.3,0.3,0, 0.4,0.4,3.5, "#1a2a5a","#0d1a3a","#14224a");
      box(0.1,0.1,0, 0.8,0.8,0.8, "#1a2a4a","#0d1a34","#141e40");
      winL(0.1,0,1.2, 0,0.1,0.25,0.5, "#4499ffaa"); winL(0.1,0,2.2, 0,0.1,0.25,0.5, "#4499ffaa");
      winR(0.1,0,1.2, 0.5,0,0.25,0.5, "#4499ffaa"); winR(0.1,0,2.2, 0.5,0,0.25,0.5, "#4499ffaa");
      // lens head
      box(0.2,0.2,3.5, 0.6,0.6,0.3, "#2255aa","#1133770","#154499","#4499ff");
      box(0.3,0.3,3.8, 0.4,0.4,0.25, "#3366cc","#1a4488","#2255aa","#66aaff");
    }
    if (tier === 1) {
      box(0.2,0.2,0, 0.6,0.6,4.5, "#1a3a6a","#0d2044","#14305a");
      box(0,0,0, 1,1,1, "#162a50","#0d1a34","#111e40");
      for(let z=1;z<4;z++){
        winL(0.2,0,z*1.1, 0,0.1,0.3,0.55, "#5599ffaa");
        winR(0.2,0,z*1.1, 0.25,0,0.3,0.55, "#5599ffaa");
      }
      box(0.1,0.1,4.5, 0.8,0.8,0.3, "#2266bb","#1144880","#155599","#4499ff");
      box(0.2,0.2,4.8, 0.6,0.6,0.3, "#3377cc","#1a5599","#2266aa","#66bbff");
      box(0.3,0.3,5.1, 0.4,0.4,0.25, "#4488ee","#2266bb","#3377cc","#88ddff");
      // side arms
      box(-0.2,0.3,3.5, 0.2,0.4,0.15, "#1a3a6a","#0d2044","#14305a");
      box(1.0,0.3,3.5, 0.2,0.4,0.15, "#1a3a6a","#0d2044","#14305a");
    }
    if (tier === 2) {
      box(0.1,0.1,0, 0.8,0.8,6, "#1a4a7a","#0d2a50","#143868");
      box(0,0,0, 1,1,1.2, "#162a58","#0d1a3c","#111e48");
      for(let z=1;z<5;z++){
        winL(0.1,0,z*1.1+0.2, 0,0.1,0.35,0.6, "#66bbffaa");
        winR(0.1,0,z*1.1+0.2, 0.3,0,0.35,0.6, "#66bbffaa");
      }
      // big lens
      box(0.05,0.05,6, 0.9,0.9,0.35, "#2277dd","#1155aa","#1a66cc","#55aaff");
      box(0.15,0.15,6.35, 0.7,0.7,0.3, "#3388ee","#1a66cc","#2277dd","#77ccff");
      box(0.25,0.25,6.65, 0.5,0.5,0.3, "#4499ff","#2277dd","#3388ee","#99ddff");
      box(0.35,0.35,6.95, 0.3,0.3,0.25, "#55aaff","#2277ee","#3399ff","#bbddff");
      // cross arms
      box(-0.3,0.35,5, 0.3,0.3,0.15, "#1a4a7a","#0d2a50","#143868");
      box(1.0,0.35,5, 0.3,0.3,0.15, "#1a4a7a","#0d2a50","#143868");
      box(0.35,-0.3,5, 0.3,0.3,0.15, "#1a4a7a","#0d2a50","#143868");
      // antenna tip
      box(0.44,0.44,7.2, 0.12,0.12,0.7, "#77ccff","#3388ee","#4499ff","#aaddff");
    }
  }

  if (id === "centri") {
    if (tier === 0) {
      // Cylindrical-ish spinning building
      box(0,0,0, 1,1,1.5, "#3a2800","#221800","#2e2200");
      box(0.1,0.1,1.5, 0.8,0.8,1.5, "#4a3200","#2a1e00","#382800","#ff8800");
      winL(0,0,0.8, 0,0.2,0.4,0.5, "#ff8800aa");
      winR(0,0,0.8, 0.3,0,0.4,0.5, "#ff8800aa");
      // vents on top
      box(0.15,0.15,3, 0.2,0.7,0.2, "#553300","#331f00","#442800");
      box(0.6,0.15,3, 0.2,0.7,0.2, "#553300","#331f00","#442800");
    }
    if (tier === 1) {
      box(0,0,0, 1,1,2, "#3a2800","#221800","#2e2200");
      box(0.05,0.05,2, 0.9,0.9,2.5, "#5a3c00","#332200","#443000","#ff8800");
      for(let z=0.5;z<2.5;z+=0.9){
        winL(0.05,0,z+2, 0,0.1,0.35,0.55, "#ff9900aa");
        winR(0.05,0,z+2, 0.4,0,0.35,0.55, "#ff9900aa");
      }
      // gear ring detail
      box(0,0,1.9, 1,1,0.2, "#442c00","#281a00","#382400");
      // exhaust stacks
      box(0.1,0.1,4.5, 0.15,0.15,0.8, "#331f00","#1f1200","#2a1a00");
      box(0.75,0.1,4.5, 0.15,0.15,0.8, "#331f00","#1f1200","#2a1a00");
      box(0.1,0.75,4.5, 0.15,0.15,0.8, "#331f00","#1f1200","#2a1a00");
      box(0.75,0.75,4.5, 0.15,0.15,0.8, "#331f00","#1f1200","#2a1a00");
    }
    if (tier === 2) {
      box(0,0,0, 1,1,2.5, "#4a3200","#2a1e00","#382800");
      box(0,0,2.5, 1,1,0.3, "#664400","#3a2600","#4e3300");
      box(0.05,0.05,2.8, 0.9,0.9,3.5, "#6a4400","#3c2800","#523800","#ffaa00");
      for(let z=0;z<3;z+=0.9){
        winL(0.05,0,z+3, 0,0.1,0.4,0.6, "#ffaa00aa");
        winR(0.05,0,z+3, 0.35,0,0.4,0.6, "#ffaa00aa");
      }
      box(0,0,6.2, 1,1,0.4, "#7a5000","#452d00","#5c3c00","#ffaa00");
      // big exhaust ring
      box(-0.1,-0.1,5.5, 1.2,1.2,0.25, "#553800","#2e2000","#442e00");
      // tall stacks
      box(0.05,0.05,6.6, 0.18,0.18,1.2, "#3a2200","#221400","#2e1c00","#ff8800");
      box(0.77,0.05,6.6, 0.18,0.18,1.2, "#3a2200","#221400","#2e1c00","#ff8800");
      box(0.05,0.77,6.6, 0.18,0.18,1.2, "#3a2200","#221400","#2e1c00","#ff8800");
      box(0.77,0.77,6.6, 0.18,0.18,1.2, "#3a2200","#221400","#2e1c00","#ff8800");
      // cap tips glowing
      box(0.05,0.05,7.8, 0.18,0.18,0.2, "#ff8800","#cc5500","#ee6600","#ffcc44");
      box(0.77,0.05,7.8, 0.18,0.18,0.2, "#ff8800","#cc5500","#ee6600","#ffcc44");
      box(0.05,0.77,7.8, 0.18,0.18,0.2, "#ff8800","#cc5500","#ee6600","#ffcc44");
      box(0.77,0.77,7.8, 0.18,0.18,0.2, "#ff8800","#cc5500","#ee6600","#ffcc44");
    }
  }

  if (id === "reactor") {
    if (tier === 0) {
      box(0,0,0, 1,1,2, "#330a0a","#1f0606","#290808");
      box(0.15,0.15,2, 0.7,0.7,1.5, "#440a0a","#280606","#360808","#ff4444");
      winL(0,0,1, 0,0.2,0.4,0.6, "#ff444499");
      winR(0,0,1, 0.3,0,0.4,0.6, "#ff444499");
      box(0.35,0.35,3.5, 0.3,0.3,0.4, "#661111","#3d0909","#520e0e","#ff6666");
    }
    if (tier === 1) {
      box(0,0,0, 1,1,2.5, "#3a0a0a","#220606","#300808");
      box(0.05,0.05,2.5, 0.9,0.9,2.5, "#550d0d","#330808","#440a0a","#ff4444");
      for(let z=0.5;z<2.5;z+=0.85){
        winL(0.05,0,z+2.5, 0,0.15,0.35,0.55, "#ff555599");
        winR(0.05,0,z+2.5, 0.4,0,0.35,0.55, "#ff555599");
      }
      // cooling fins
      box(-0.15,0.1,3, 0.15,0.8,1.5, "#2a0808","#180505","#220606");
      box(1.0,0.1,3, 0.15,0.8,1.5, "#2a0808","#180505","#220606");
      // core dome
      box(0.2,0.2,5, 0.6,0.6,0.6, "#881111","#4d0909","#660e0e","#ff3344");
      box(0.3,0.3,5.6, 0.4,0.4,0.4, "#aa1122","#661011","#881719","#ff5566");
      box(0.4,0.4,6, 0.2,0.2,0.3, "#dd1133","#881020","#aa1528","#ff7788");
    }
    if (tier === 2) {
      box(0,0,0, 1,1,3, "#440a0a","#280606","#380808");
      box(0,0,3, 1,1,0.35, "#661111","#3d0909","#520e0e");
      box(0.05,0.05,3.35, 0.9,0.9,3.5, "#660d0d","#3d0808","#520a0a","#ff2233");
      for(let z=0;z<3;z+=0.9){
        winL(0.05,0,z+3.5, 0,0.1,0.4,0.65, "#ff334499");
        winR(0.05,0,z+3.5, 0.35,0,0.4,0.65, "#ff334499");
      }
      // big cooling fins
      box(-0.2,0.05,4, 0.2,0.9,2, "#330808","#1f0505","#290606");
      box(1.0,0.05,4, 0.2,0.9,2, "#330808","#1f0505","#290606");
      box(0.05,-0.2,4, 0.9,0.2,2, "#330808","#1f0505","#290606");
      // reactor top
      box(0.1,0.1,6.85, 0.8,0.8,0.4, "#880f0f","#4d0808","#660c0c","#ff2244");
      box(0.2,0.2,7.25, 0.6,0.6,0.5, "#bb1122","#771018","#991620","#ff4455");
      box(0.3,0.3,7.75, 0.4,0.4,0.5, "#ee1133","#991020","#bb1528","#ff6677");
      box(0.38,0.38,8.25, 0.24,0.24,0.4, "#ff1144","#bb1030","#dd1438","#ff88aa");
      // warning rings
      box(0,0,6.8, 1,1,0.1, "#882222","#551515","#661c1c");
      box(0,0,3.3, 1,1,0.1, "#882222","#551515","#661c1c");
    }
  }

  if (id === "ai") {
    if (tier === 0) {
      box(0,0,0, 1,1,3, "#1f0a33","#120620","#190828");
      winL(0,0,1, 0,0.2,0.4,0.55, "#cc44ffaa"); winL(0,0,2, 0,0.2,0.4,0.55, "#cc44ffaa");
      winR(0,0,1, 0.3,0,0.4,0.55, "#cc44ffaa"); winR(0,0,2, 0.3,0,0.4,0.55, "#cc44ffaa");
      box(0.3,0.3,3, 0.4,0.4,0.8, "#330a55","#1f0634","#280842","#cc44ff");
    }
    if (tier === 1) {
      box(0,0,0, 1,1,4, "#2a0a44","#180628","#220836");
      for(let z=0.8;z<3.5;z+=1){
        winL(0,0,z, 0,0.15,0.45,0.6, "#dd66ffaa");
        winR(0,0,z, 0.3,0,0.45,0.6, "#dd66ffaa");
      }
      // hexagon-ish top (stacked boxes)
      box(0.1,0.1,4, 0.8,0.8,0.5, "#440a77","#280450","#360864","#bb33ff");
      box(0.2,0.2,4.5, 0.6,0.6,0.5, "#5a0a99","#360666","#460880","#cc44ff");
      box(0.3,0.3,5, 0.4,0.4,0.5, "#7a0acc","#4a0688","#5e08aa","#dd66ff");
      // side panels
      box(-0.15,0.1,2, 0.15,0.8,1, "#1f0833","#120520","#190828");
      box(1.0,0.1,2, 0.15,0.8,1, "#1f0833","#120520","#190828");
    }
    if (tier === 2) {
      box(0,0,0, 1,1,5, "#330a55","#1f0634","#280842");
      for(let z=0.7;z<4.5;z+=0.9){
        winL(0,0,z, 0,0.12,0.5,0.65, "#ee88ffaa");
        winR(0,0,z, 0.3,0,0.5,0.65, "#ee88ffaa");
      }
      // pyramid brain tower
      box(0.05,0.05,5, 0.9,0.9,0.5, "#550aaa","#330688","#440896","#bb33ff");
      box(0.12,0.12,5.5, 0.76,0.76,0.5, "#7711bb","#490880","#5c0998","#cc44ff");
      box(0.2,0.2,6, 0.6,0.6,0.5, "#9922cc","#5f0d88","#7a10aa","#dd55ff");
      box(0.28,0.28,6.5, 0.44,0.44,0.5, "#bb33ee","#771599","#9920bb","#ee77ff");
      box(0.36,0.36,7, 0.28,0.28,0.5, "#cc44ff","#882daa","#aa38cc","#ffaaff");
      box(0.43,0.43,7.5, 0.14,0.14,0.8, "#dd66ff","#aa44cc","#bb55ee","#ffccff");
      // big side antenna arrays
      box(-0.25,0.1,3, 0.25,0.8,1.2, "#220833","#140520","#1c0628");
      box(1.0,0.1,3, 0.25,0.8,1.2, "#220833","#140520","#1c0628");
      box(0.1,-0.25,3, 0.8,0.25,1.2, "#220833","#140520","#1c0628");
      // data rings
      box(-0.05,-0.05,4.9, 1.1,1.1,0.15, "#441177","#2a0b4a","#380e60");
      box(-0.05,-0.05,2.9, 1.1,1.1,0.15, "#441177","#2a0b4a","#380e60");
    }
  }

  if (id === "portal") {
    if (tier === 0) {
      box(0,0,0, 1,1,1.5, "#00223a","#001525","#001c30");
      // portal arch
      box(0,0,1.5, 0.25,1,2, "#003355","#001f33","#002944","#00ccff");
      box(0.75,0,1.5, 0.25,1,2, "#003355","#001f33","#002944","#00ccff");
      box(0,0,3.5, 1,1,0.35, "#004466","#002640","#003655","#00ddff");
    }
    if (tier === 1) {
      box(0,0,0, 1,1,1.5, "#002f4f","#001c30","#002640");
      // taller arch
      box(0,0,1.5, 0.25,1,3, "#004a77","#002d49","#003d62","#00aaee");
      box(0.75,0,1.5, 0.25,1,3, "#004a77","#002d49","#003d62","#00aaee");
      box(0.1,0.1,4.5, 0.8,0.8,0.5, "#005588","#003355","#004470","#00ccff");
      // inner glow center
      box(0.2,0.1,1.5, 0.6,0.8,3, "#001a2a","#000f19","#001522","#00ddff");
      box(0.3,0.2,1.8, 0.4,0.6,2.5, "#002233","#001322","#001c2c","#44eeff");
      // portal ring
      box(-0.1,0,4.8, 1.2,1,0.3, "#0066aa","#003d66","#0052888","#00ddff");
    }
    if (tier === 2) {
      box(0,0,0, 1,1,2, "#003355","#001f33","#002944");
      // massive portal gate
      box(0,0,2, 0.2,1,4.5, "#0066aa","#003d66","#005288","#00aaff");
      box(0.8,0,2, 0.2,1,4.5, "#0066aa","#003d66","#005288","#00aaff");
      box(0,0,6.5, 1,1,0.4, "#0088cc","#0055880","#006699","#00ddff");
      // swirling portal inner
      box(0.15,0.05,2, 0.7,0.9,4.5, "#001a33","#000f22","#001528","#0088ff");
      box(0.25,0.15,2.3, 0.5,0.7,3.9, "#001122","#000a18","#000f1e","#00aaff");
      box(0.32,0.22,2.6, 0.36,0.56,3.3, "#001833","#000e22","#001428","#00ccff");
      // energy rings around gate
      box(-0.2,-0.2,3, 1.4,1.4,0.2, "#004488","#002855","#003870","#0099ee");
      box(-0.2,-0.2,5, 1.4,1.4,0.2, "#004488","#002855","#003870","#0099ee");
      box(-0.2,-0.2,6.5,1.4,1.4,0.2, "#0055aa","#003366","#004488","#00bbff");
      // corner pillars
      box(0,0,2, 0.15,0.15,4.5, "#0077bb","#004477","#005e99","#00ccff");
      box(0.85,0,2, 0.15,0.15,4.5, "#0077bb","#004477","#005e99","#00ccff");
    }
  }

  if (id === "clone") {
    if (tier === 0) {
      box(0,0,0, 1,1,2, "#0a3322","#061f14","#082c1c");
      box(0.2,0.2,2, 0.6,0.6,1.5, "#0d4428","#081f14","#0a3820","#00ff88");
      winL(0,0,1, 0,0.2,0.4,0.6, "#00ff8899");
      winR(0,0,1, 0.3,0,0.4,0.6, "#00ff8899");
    }
    if (tier === 1) {
      box(0,0,0, 1,1,2.5, "#0a3322","#061f14","#082c1c");
      box(0.05,0.05,2.5, 0.9,0.9,3, "#0d5530","#082a18","#0a4428","#00ff88");
      for(let z=0.5;z<2.5;z+=0.9){
        winL(0.05,0,z+2.5, 0,0.15,0.4,0.6, "#44ffaa99");
        winR(0.05,0,z+2.5, 0.35,0,0.4,0.6, "#44ffaa99");
      }
      // clone tanks on top
      box(0.1,0.1,5.5, 0.3,0.3,1.0, "#22aa55","#144433","#1a7744","#00ff88");
      box(0.6,0.1,5.5, 0.3,0.3,1.0, "#22aa55","#144433","#1a7744","#00ff88");
      box(0.1,0.6,5.5, 0.3,0.3,1.0, "#22aa55","#144433","#1a7744","#00ff88");
      box(0.6,0.6,5.5, 0.3,0.3,1.0, "#22aa55","#144433","#1a7744","#00ff88");
      // connector bridge
      box(0.2,0.35,5.5, 0.6,0.3,0.3, "#188844","#0d5528","#128838");
    }
    if (tier === 2) {
      box(0,0,0, 1,1,3, "#0d4428","#082a18","#0a3822");
      box(0,0,3, 1,1,0.3, "#11553a","#0a3326","#0e4430");
      box(0.05,0.05,3.3, 0.9,0.9,4, "#0d6638","#084020","#0a5530","#00ff88");
      for(let z=0;z<3.5;z+=0.9){
        winL(0.05,0,z+3.5, 0,0.1,0.45,0.65, "#55ffaa99");
        winR(0.05,0,z+3.5, 0.35,0,0.45,0.65, "#55ffaa99");
      }
      // 4 clone cylinders
      for(let [cx,cy] of [[0.05,0.05],[0.55,0.05],[0.05,0.55],[0.55,0.55]]){
        box(cx,cy,7.3, 0.4,0.4,1.5, "#22cc66","#14884a","#1aaa55","#00ff88");
        box(cx+0.08,cy+0.08,8.8, 0.24,0.24,0.4, "#44ee88","#22aa55","#33cc66","#88ffaa");
      }
      // dna helix pipes (approximated)
      box(0.47,0.47,7.3, 0.06,0.06,2, "#33dd77","#1a9944","#28bb55","#66ffaa");
      // top connector
      box(0,0,7.2, 1,1,0.2, "#0f7740","#094d28","#0c6134","#22ee77");
      // glow ring
      box(-0.1,-0.1,7.1, 1.2,1.2,0.15, "#118844","#0a5528","#0e6e36");
    }
  }

  return shapes;
}

// ─── BUILDINGS CONFIG ─────────────────────────────────────────────────────────
const BUILDINGS = [
  { id:"flask",   col:0, row:0, tiers:[
    {unlockAt:0,    label:"Kolf Station"},
    {unlockAt:200,  label:"Kolf Lab"},
    {unlockAt:5000, label:"Mega Kolf"},
  ]},
  { id:"micro",   col:2.5, row:0, tiers:[
    {unlockAt:100,   label:"Microscoop"},
    {unlockAt:1000,  label:"Kwantum Micro"},
    {unlockAt:20000, label:"Mega Micro"},
  ]},
  { id:"centri",  col:5, row:0, tiers:[
    {unlockAt:500,   label:"Centrifuge"},
    {unlockAt:5000,  label:"Turbo Centrifuge"},
    {unlockAt:50000, label:"Mega Centrifuge"},
  ]},
  { id:"reactor", col:1, row:2.5, tiers:[
    {unlockAt:2000,   label:"Plasma Reactor"},
    {unlockAt:20000,  label:"Fusion Reactor"},
    {unlockAt:200000, label:"Hyper Reactor"},
  ]},
  { id:"ai",      col:3.5, row:2.5, tiers:[
    {unlockAt:10000,  label:"AI Core"},
    {unlockAt:100000, label:"Neuraal Netwerk"},
    {unlockAt:500000, label:"Superintelligentie"},
  ]},
  { id:"portal",  col:0.5, row:4.5, tiers:[
    {unlockAt:50000,   label:"Dimensie Portaal"},
    {unlockAt:300000,  label:"Mega Portaal"},
    {unlockAt:2000000, label:"Dimensiepoort"},
  ]},
  { id:"clone",   col:4, row:4.5, tiers:[
    {unlockAt:200000,  label:"Kloonkamer"},
    {unlockAt:1000000, label:"Kloon Lab"},
    {unlockAt:5000000, label:"Kloon Nexus"},
  ]},
];

const UPGRADES = [
  {id:"bunsen",    name:"Bunsen Brander", desc:"+1 per klik", baseCost:50,     baseBonus:1,  type:"click",      icon:"🔥",maxLevel:20},
  {id:"microscope",name:"Microscoop",     desc:"+0.5/sec",    baseCost:100,    baseBonus:.5, type:"passive",    icon:"🔬",maxLevel:30},
  {id:"centrifuge",name:"Centrifuge",     desc:"+2/sec",      baseCost:500,    baseBonus:2,  type:"passive",    icon:"⚙️",maxLevel:25},
  {id:"reactor",   name:"Reactor",        desc:"+10/sec",     baseCost:2000,   baseBonus:10, type:"passive",    icon:"⚛️",maxLevel:20},
  {id:"ai",        name:"AI Core",        desc:"+50/sec",     baseCost:10000,  baseBonus:50, type:"passive",    icon:"🧠",maxLevel:15},
  {id:"portal",    name:"Portaal",        desc:"+250/sec",    baseCost:50000,  baseBonus:250,type:"passive",    icon:"🌀",maxLevel:10},
  {id:"clone",     name:"Kloon Kamer",    desc:"×1.5 passief",baseCost:200000, baseBonus:1,  type:"multiplier", icon:"🧬",maxLevel:5},
];

function formatNum(n){
  if(n>=1e12)return(n/1e12).toFixed(2)+"T";
  if(n>=1e9) return(n/1e9).toFixed(2)+"B";
  if(n>=1e6) return(n/1e6).toFixed(2)+"M";
  if(n>=1e3) return(n/1e3).toFixed(2)+"K";
  return Math.floor(n).toString();
}

// ─── SCENE ────────────────────────────────────────────────────────────────────
const VW=380, VH=240;
const OX=VW*0.5, OY=30; // scene origin

function IsoScene({buildings, totalEarned, newBldgs, onClickScene, clickEffects}){
  // Collect all renderable shapes with depth
  const allShapes=[];

  // Ground tiles
  for(let r=0;r<7;r++) for(let c=0;c<7;c++){
    const p=iso(c,r,0);
    const lit=buildings.some(b=>Math.abs(b.col-c)<1.5&&Math.abs(b.row-r)<1.5&&b.tiers.some(t=>totalEarned>=t.unlockAt));
    const corners=tileCorners(c,r,0).map(p=>[p.x+OX,p.y+OY]);
    allShapes.push({depth:c+r-0.01, shape:{
      pts:corners.map(([x,y])=>`${x},${y}`).join(" "),
      fill:lit?"#0c2414":"#071008",
      stroke:lit?"rgba(0,255,100,0.13)":"rgba(0,255,100,0.03)",
      strokeW:0.5,
    }});
  }

  // Buildings
  buildings.forEach(bdef=>{
    const tierIdx=[...bdef.tiers].reverse().findIndex(t=>totalEarned>=t.unlockAt);
    if(tierIdx<0) return;
    const activeTierN=bdef.tiers.length-1-tierIdx;
    const bx=OX+iso(bdef.col,bdef.row,0).x;
    const by=OY+iso(bdef.col,bdef.row,0).y;
    const shapes=drawBuilding(bdef.id, activeTierN, bx, by);
    shapes.forEach((sh,si)=>{
      allShapes.push({
        depth: bdef.col+bdef.row + si*0.001,
        shape: sh,
      });
    });
  });

  allShapes.sort((a,b)=>a.depth-b.depth);

  return(
    <svg viewBox={`0 0 ${VW} ${VH}`} width="100%" height="100%" style={{display:"block",cursor:"pointer"}} onClick={onClickScene}>
      <defs>
        <radialGradient id="bg" cx="50%" cy="50%" r="80%">
          <stop offset="0%" stopColor="#041a09"/>
          <stop offset="100%" stopColor="#010804"/>
        </radialGradient>
        <filter id="glow4" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="3" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="glow2" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="1.5" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <rect width={VW} height={VH} fill="url(#bg)"/>
      {/* Stars */}
      {[...Array(30)].map((_,i)=>(
        <circle key={i} cx={(i*137.5)%VW} cy={(i*79)%(VH*0.55)}
          r={i%6===0?1.3:.7} fill="#00ff64" opacity={.06+(i%4)*.04}/>
      ))}
      {/* Shapes */}
      {allShapes.map((el,i)=>{
        const {shape:s}=el;
        return(
          <polygon key={i} points={s.pts}
            fill={s.fill}
            stroke={s.stroke||"#010804"}
            strokeWidth={s.strokeW||0.5}
            filter={s.glow?"url(#glow2)":undefined}
            opacity={s.opacity||1}
          />
        );
      })}
      {/* Click floaters */}
      {clickEffects.map(ef=>(
        <text key={ef.id} x={ef.x} y={ef.y}
          fill="#00ff64" fontSize="13" fontWeight="bold"
          fontFamily="'Courier New',monospace" textAnchor="middle"
          style={{animation:"svgUp 1s ease-out forwards",pointerEvents:"none",
            filter:"drop-shadow(0 0 5px rgba(0,255,100,.9))"}}>
          +{formatNum(ef.value)}
        </text>
      ))}
      {totalEarned<1&&(
        <text x={VW/2} y={VH-10} fill="rgba(0,255,100,0.3)" fontSize="9"
          fontFamily="'Courier New',monospace" textAnchor="middle" letterSpacing="2">
          TIKT OM TE STARTEN
        </text>
      )}
    </svg>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
export default function MadLabClicker(){
  const [experiments, setExperiments]=useState(0);
  const [totalEarned, setTotalEarned]=useState(0);
  const [levels, setLevels]=useState(()=>Object.fromEntries(UPGRADES.map(u=>[u.id,0])));
  const [clickEffects, setClickEffects]=useState([]);
  const [tab, setTab]=useState("upgrades");
  const [newBldgs, setNewBldgs]=useState([]);
  const [toast, setToast]=useState(null);
  const effectId=useRef(0);
  const prevKeys=useRef([]);
  const sceneRef=useRef(null);

  const getUpgradeCost=(u,lvl)=>Math.floor(u.baseCost*Math.pow(1.5,lvl));
  const getClickPower=useCallback(()=>1+(levels["bunsen"]||0),[levels]);
  const getPassiveRate=useCallback(()=>{
    let rate=0,mult=1;
    UPGRADES.forEach(u=>{const lvl=levels[u.id]||0;
      if(u.type==="passive") rate+=lvl*u.baseBonus;
      if(u.type==="multiplier") mult*=1+lvl*0.5;
    });
    return rate*mult;
  },[levels]);

  useEffect(()=>{
    const rate=getPassiveRate(); if(!rate)return;
    const id=setInterval(()=>{setExperiments(e=>e+rate/20);setTotalEarned(t=>t+rate/20);},50);
    return ()=>clearInterval(id);
  },[getPassiveRate]);

  useEffect(()=>{
    BUILDINGS.forEach(b=>b.tiers.forEach(tier=>{
      const key=`${b.id}-${tier.unlockAt}`;
      if(totalEarned>=tier.unlockAt&&!prevKeys.current.includes(key)){
        prevKeys.current.push(key);
        setNewBldgs(prev=>prev.includes(b.id)?prev:[...prev,b.id]);
        setToast(tier.label);
        setTimeout(()=>setNewBldgs(prev=>prev.filter(x=>x!==b.id)),1500);
        setTimeout(()=>setToast(null),3000);
      }
    }));
  },[totalEarned]);

  const handleSceneClick=useCallback((e)=>{
    const power=getClickPower();
    setExperiments(ex=>ex+power);
    setTotalEarned(t=>t+power);
    const id=effectId.current++;
    const rect=sceneRef.current?.getBoundingClientRect();
    if(!rect)return;
    const x=(e.clientX-rect.left)/rect.width*VW;
    const y=(e.clientY-rect.top)/rect.height*VH;
    setClickEffects(prev=>[...prev,{id,x,y,value:power}]);
    setTimeout(()=>setClickEffects(prev=>prev.filter(ef=>ef.id!==id)),1000);
  },[getClickPower]);

  const handleUpgrade=useCallback((upgrade)=>{
    const lvl=levels[upgrade.id]; if(lvl>=upgrade.maxLevel)return;
    const cost=getUpgradeCost(upgrade,lvl);
    setExperiments(e=>{
      if(e<cost)return e;
      setLevels(prev=>({...prev,[upgrade.id]:prev[upgrade.id]+1}));
      return e-cost;
    });
  },[levels]);

  const passiveRate=getPassiveRate(), clickPower=getClickPower();
  const allTiers=BUILDINGS.flatMap(b=>b.tiers.map(t=>({...t,bid:b.id})));
  const nextTier=allTiers.filter(t=>totalEarned<t.unlockAt).sort((a,b)=>a.unlockAt-b.unlockAt)[0];

  return(
    <div style={{height:"100dvh",background:"#010804",color:"#c8f0d0",fontFamily:"'Courier New',monospace",display:"flex",flexDirection:"column",overflow:"hidden",maxWidth:"480px",margin:"0 auto"}}>
      <style>{`
        *{box-sizing:border-box;}
        @keyframes svgUp{0%{transform:translateY(0);opacity:1;}100%{transform:translateY(-40px);opacity:0;}}
        @keyframes toastIn{0%{transform:translateX(-50%) translateY(20px);opacity:0;}20%{transform:translateX(-50%) translateY(0);opacity:1;}80%{transform:translateX(-50%) translateY(0);opacity:1;}100%{transform:translateX(-50%) translateY(-10px);opacity:0;}}
        @keyframes flicker{0%,100%{opacity:1;}40%{opacity:.8;}75%{opacity:.95;}}
        ::-webkit-scrollbar{width:3px;}
        ::-webkit-scrollbar-thumb{background:rgba(0,255,100,.2);border-radius:2px;}
        .upg-btn:not(:disabled):active{background:rgba(0,255,100,.14)!important;}
      `}</style>

      {/* HEADER */}
      <div style={{padding:"8px 14px",borderBottom:"1px solid rgba(0,255,100,.12)",background:"rgba(0,6,2,.99)",display:"flex",alignItems:"center",gap:"8px",flexShrink:0,zIndex:20}}>
        <span style={{fontSize:"15px"}}>⚗️</span>
        <div style={{flex:1}}>
          <div style={{fontSize:"11px",fontWeight:"bold",letterSpacing:"3px",color:"#00ff64",textShadow:"0 0 10px rgba(0,255,100,.55)",animation:"flicker 5s infinite"}}>MAD SCIENCE LAB</div>
        </div>
        <div style={{display:"flex",gap:"14px"}}>
          {[["KLIK",`+${formatNum(clickPower)}`],["/SEC",formatNum(passiveRate)]].map(([l,v])=>(
            <div key={l} style={{textAlign:"right"}}>
              <div style={{fontSize:"7px",color:"rgba(0,255,100,.4)",letterSpacing:"1px"}}>{l}</div>
              <div style={{fontSize:"12px",color:"#00cc50",fontWeight:"bold"}}>{v}</div>
            </div>
          ))}
        </div>
      </div>

      {/* COUNTER */}
      <div style={{padding:"5px 14px",background:"rgba(0,8,3,.98)",borderBottom:"1px solid rgba(0,255,100,.07)",display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
        <div>
          <div style={{fontSize:"7px",color:"rgba(0,255,100,.4)",letterSpacing:"2px"}}>EXPERIMENTEN</div>
          <div style={{fontSize:"26px",fontWeight:"bold",color:"#00ff64",textShadow:"0 0 12px rgba(0,255,100,.5)",lineHeight:1.1}}>{formatNum(experiments)}</div>
        </div>
        {nextTier&&(
          <div style={{textAlign:"right",minWidth:"120px"}}>
            <div style={{fontSize:"7px",color:"rgba(0,255,100,.35)",letterSpacing:"1px"}}>VOLGENDE</div>
            <div style={{fontSize:"9px",color:"rgba(0,255,100,.6)",marginBottom:"2px"}}>{nextTier.label}</div>
            <div style={{height:"3px",background:"rgba(0,255,100,.1)",borderRadius:"2px",overflow:"hidden"}}>
              <div style={{height:"100%",width:`${Math.min(totalEarned/nextTier.unlockAt,1)*100}%`,background:"linear-gradient(90deg,#00ff64,#00ffaa)",transition:"width .3s",boxShadow:"0 0 5px #00ff64"}}/>
            </div>
            <div style={{fontSize:"7px",color:"rgba(0,255,100,.3)",marginTop:"2px"}}>{formatNum(totalEarned)}/{formatNum(nextTier.unlockAt)}</div>
          </div>
        )}
      </div>

      {/* SCENE */}
      <div ref={sceneRef} style={{flex:"0 0 240px",flexShrink:0,position:"relative",overflow:"hidden"}}>
        <IsoScene buildings={BUILDINGS} totalEarned={totalEarned} newBldgs={newBldgs}
          onClickScene={handleSceneClick} clickEffects={clickEffects}/>
      </div>

      {/* TABS */}
      <div style={{display:"flex",borderBottom:"1px solid rgba(0,255,100,.1)",flexShrink:0,background:"rgba(0,5,2,.99)"}}>
        {[["upgrades","⚙️ Upgrades"],["buildings","🏭 Gebouwen"]].map(([key,label])=>(
          <button key={key} onClick={()=>setTab(key)} style={{flex:1,padding:"9px",background:tab===key?"rgba(0,255,100,.07)":"transparent",border:"none",borderBottom:tab===key?"2px solid #00ff64":"2px solid transparent",color:tab===key?"#00ff64":"rgba(0,255,100,.38)",fontFamily:"'Courier New',monospace",fontSize:"11px",letterSpacing:"1px",cursor:"pointer",transition:"all .15s",WebkitTapHighlightColor:"transparent"}}>{label}</button>
        ))}
      </div>

      {/* SCROLL */}
      <div style={{flex:1,overflowY:"auto",padding:"10px 10px 28px"}}>
        {tab==="upgrades"&&(
          <div style={{display:"flex",flexDirection:"column",gap:"7px"}}>
            {UPGRADES.map(upgrade=>{
              const lvl=levels[upgrade.id],cost=getUpgradeCost(upgrade,lvl);
              const can=experiments>=cost,maxed=lvl>=upgrade.maxLevel,prog=lvl/upgrade.maxLevel;
              return(
                <button key={upgrade.id} className="upg-btn" onClick={()=>handleUpgrade(upgrade)} disabled={!can||maxed}
                  style={{background:"rgba(0,10,4,.9)",border:`1px solid ${can&&!maxed?"rgba(0,255,100,.3)":"rgba(0,255,100,.07)"}`,borderRadius:"8px",padding:"10px 11px",cursor:can&&!maxed?"pointer":"default",color:"#c8f0d0",textAlign:"left",position:"relative",overflow:"hidden",opacity:maxed?.5:can?1:.42,WebkitTapHighlightColor:"transparent",transition:"border-color .15s,opacity .15s"}}>
                  <div style={{position:"absolute",inset:0,background:`linear-gradient(90deg,rgba(0,255,100,.05) ${prog*100}%,transparent ${prog*100}%)`,pointerEvents:"none"}}/>
                  <div style={{display:"flex",alignItems:"center",gap:"9px"}}>
                    <span style={{fontSize:"20px",flexShrink:0}}>{upgrade.icon}</span>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{display:"flex",justifyContent:"space-between",gap:"6px"}}>
                        <span style={{fontSize:"11px",fontWeight:"bold"}}>{upgrade.name}</span>
                        <span style={{fontSize:"10px",flexShrink:0,fontWeight:"bold",color:maxed?"#00ff64":can?"#00ff64":"rgba(0,255,100,.3)"}}>{maxed?"MAX ✓":`${formatNum(cost)} 🧪`}</span>
                      </div>
                      <div style={{fontSize:"9px",color:"rgba(0,255,100,.42)",marginTop:"1px"}}>{upgrade.desc}</div>
                      <div style={{display:"flex",alignItems:"center",gap:"5px",marginTop:"4px"}}>
                        <div style={{display:"flex",gap:"2px"}}>
                          {Array.from({length:Math.min(upgrade.maxLevel,20)}).map((_,i)=>(
                            <div key={i} style={{width:"4px",height:"4px",borderRadius:"1px",background:i<Math.min(lvl,20)?"rgba(0,255,100,.75)":"rgba(0,255,100,.1)"}}/>
                          ))}
                        </div>
                        <span style={{fontSize:"8px",color:"rgba(0,255,100,.3)"}}>{lvl}/{upgrade.maxLevel}</span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
        {tab==="buildings"&&(
          <div style={{display:"flex",flexDirection:"column",gap:"7px"}}>
            {BUILDINGS.map(b=>{
              const activeTier=[...b.tiers].reverse().find(t=>totalEarned>=t.unlockAt);
              const nextT=b.tiers.find(t=>totalEarned<t.unlockAt);
              const unlocked=!!activeTier,tierIdx=activeTier?b.tiers.indexOf(activeTier):-1;
              return(
                <div key={b.id} style={{background:unlocked?"rgba(0,10,4,.9)":"rgba(0,4,2,.6)",border:`1px solid ${unlocked?"rgba(0,255,100,.2)":"rgba(0,255,100,.06)"}`,borderRadius:"8px",padding:"10px 12px",opacity:unlocked?1:.45}}>
                  <div style={{display:"flex",alignItems:"center",gap:"10px"}}>
                    <div style={{width:"30px",height:"30px",borderRadius:"6px",fontSize:"16px",background:unlocked?"rgba(0,255,100,.08)":"rgba(0,255,100,.03)",border:"1px solid rgba(0,255,100,.1)",display:"flex",alignItems:"center",justifyContent:"center"}}>{unlocked?"✅":"🔒"}</div>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",justifyContent:"space-between"}}>
                        <span style={{fontSize:"11px",fontWeight:"bold",color:unlocked?"#00ff64":"rgba(0,255,100,.4)"}}>{unlocked?activeTier.label:b.tiers[0].label}</span>
                        <span style={{fontSize:"9px",color:"rgba(0,255,100,.4)"}}>{unlocked?`Tier ${tierIdx+1}/${b.tiers.length}`:"🔒"}</span>
                      </div>
                      <div style={{display:"flex",gap:"3px",marginTop:"5px"}}>
                        {b.tiers.map((tier,i)=>(
                          <div key={i} style={{flex:1,height:"4px",borderRadius:"2px",background:totalEarned>=tier.unlockAt?"rgba(0,255,100,.7)":"rgba(0,255,100,.1)",boxShadow:totalEarned>=tier.unlockAt?"0 0 5px rgba(0,255,100,.5)":"none",transition:"background .5s"}}/>
                        ))}
                      </div>
                      {nextT&&<div style={{fontSize:"8px",color:"rgba(0,255,100,.3)",marginTop:"4px"}}>Volgende: {nextT.label} — {formatNum(nextT.unlockAt)} exp</div>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* TOAST */}
      {toast&&(
        <div style={{position:"fixed",bottom:"80px",left:"50%",background:"rgba(0,14,6,.99)",border:"1px solid rgba(0,255,100,.6)",borderRadius:"10px",padding:"10px 18px",display:"flex",alignItems:"center",gap:"10px",boxShadow:"0 0 30px rgba(0,255,100,.4)",animation:"toastIn 3s ease forwards",zIndex:200,backdropFilter:"blur(10px)",whiteSpace:"nowrap"}}>
          <span style={{fontSize:"20px"}}>🏗️</span>
          <div>
            <div style={{fontSize:"7px",color:"rgba(0,255,100,.5)",letterSpacing:"2px"}}>NIEUW GEBOUW</div>
            <div style={{fontSize:"13px",color:"#00ff64",fontWeight:"bold"}}>{toast}</div>
          </div>
        </div>
      )}
    </div>
  );
}
