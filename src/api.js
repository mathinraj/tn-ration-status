const BASE = "https://portalwebservice.tnpds.gov.in";

async function post(path, body = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function fetchDistricts() {
  const data = await post("/portalreport/stateReport");
  return data.stateLevelStatsReportDtoList
    .map((d) => ({
      id: d.districtId,
      name: d.districtName,
      tname: d.ldistrictName,
      code: d.districtCode,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchTaluks(districtId, districtName) {
  const data = await post("/portalreport/districtReport", {
    districtId,
    districtName,
  });
  return data.stateLevelStatsReportDtoList
    .map((t) => ({
      id: t.talukId,
      name: t.talukName,
      tname: t.ltalukName,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchShops(talukId) {
  const data = await post("/portalreport/talukReport", { talukId });
  return data.stateLevelStatsReportDtoList
    .map((s) => ({
      code: s.fpsCode,
      id: s.fpsId,
      name: s.fpsName || s.villageName,
      incharge: s.fpsIncharge,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchShopStatus(code, id) {
  return post("/portal/fpslocationdetails", { code, id });
}
