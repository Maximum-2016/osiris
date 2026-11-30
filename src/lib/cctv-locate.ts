/**
 * Find one camera by its id without the whole-world catalogue.
 *
 * On a long-lived process the catalogue route keeps every camera in memory.
 * A Vercel function that only serves frames does not, and the disk snapshot
 * is not there either, so a frame request has to ask the source that owns
 * this id. The id's prefix names that source. Callers still pass an id, never
 * a URL.
 */
import { stealthFetch } from '@/lib/stealthFetch';

/** How long a cold source may take. The frame route's own fetch sits after this. */
export const LOOKUP_BUDGET_MS = 12_000;

type Loader = () => Promise<unknown[]>;

/** One module, imported only when an id from that source is asked for. */
const from = <T extends Record<string, unknown>>(importer: () => Promise<T>, name: keyof T): Loader =>
  () => importer().then(mod => {
    const fn = mod[name];
    if (typeof fn !== 'function') throw new Error(`Camera source ${String(name)} is missing`);
    return (fn as () => Promise<unknown[]>)();
  });

/** One source, shared by every prefix it publishes. */
const canada511 = from(() => import('@/app/api/cctv/canada511'), 'fetchCanada511Cameras');
const france = from(() => import('@/app/api/cctv/france'), 'fetchFranceCameras');
const sweden = from(() => import('@/app/api/cctv/sweden'), 'fetchSwedenCameras');
const inforoute = from(() => import('@/app/api/cctv/inforoute'), 'fetchInforouteCameras');

/**
 * Longest prefix wins, so `jp-river-` is not served by the `jp-` list and
 * `nl-rws-` is not served by Newfoundland's `nl-`.
 */
const PREFIXES: Array<[string, Loader]> = [
  ['jp-river-', from(() => import('@/app/api/cctv/japan-rivers'), 'fetchJapanRiverCameras')],
  ['jp-', from(() => import('@/app/api/cctv/japan'), 'fetchJapanCameras')],
  ['txdot-', from(() => import('@/app/api/cctv/texas'), 'fetchTexasCameras')],
  ['tw-thb-', from(() => import('@/app/api/cctv/taiwan'), 'fetchTaiwanCameras')],
  ['udot-', from(() => import('@/app/api/cctv/utah'), 'fetchUtahCameras')],
  ['dgt-', from(() => import('@/app/api/cctv/spain'), 'fetchSpainCameras')],
  ['asfinag-', from(() => import('@/app/api/cctv/asfinag'), 'fetchAsfinagCameras')],
  ['ny511-', from(() => import('@/app/api/cctv/cars511x'), 'fetchNewYorkCameras')],
  ['vdot-', from(() => import('@/app/api/cctv/virginia'), 'fetchVirginiaCameras')],
  ['wsdot-', from(() => import('@/app/api/cctv/wsdot'), 'fetchWsdotCameras')],
  ['se-tv-', sweden],
  ['se-cs-', sweden],
  ['mn511-', from(() => import('@/app/api/cctv/cars511x'), 'fetchMinnesotaCameras')],
  ['pa511-', from(() => import('@/app/api/cctv/pennsylvania'), 'fetchPennsylvaniaCameras')],
  ['sanral-', from(() => import('@/app/api/cctv/south-africa'), 'fetchSouthAfricaCameras')],
  ['odot-', from(() => import('@/app/api/cctv/oregon'), 'fetchOregonCameras')],
  ['ohgo-', from(() => import('@/app/api/cctv/ohio'), 'fetchOhioCameras')],
  ['bc-cam-', fetchDriveBc],
  ['hk-', from(() => import('@/app/api/cctv/hongkong'), 'fetchHongKongCameras')],
  ['co511-', from(() => import('@/app/api/cctv/cars511x'), 'fetchColoradoCameras')],
  ['it-aspi-', from(() => import('@/app/api/cctv/italy'), 'fetchItalyCameras')],
  ['on-', from(() => import('@/app/api/cctv/ontario'), 'fetchOntarioCameras')],
  ['tfl-', fetchTfL],
  ['fin-', from(() => import('@/app/api/cctv/finland'), 'fetchFinlandCameras')],
  ['mdot-', from(() => import('@/app/api/cctv/michigan'), 'fetchMichiganCameras')],
  ['scdot-', from(() => import('@/app/api/cctv/southcarolina'), 'fetchSouthCarolinaCameras')],
  ['indot-', from(() => import('@/app/api/cctv/indiana'), 'fetchIndianaCameras')],
  ['quebec511-', fetchQuebec511],
  ['adot-', from(() => import('@/app/api/cctv/arizona'), 'fetchArizonaCameras')],
  ['chart-', from(() => import('@/app/api/cctv/maryland'), 'fetchMarylandCameras')],
  ['ksdot-', from(() => import('@/app/api/cctv/cars-graphql'), 'fetchKansasCameras')],
  ['wisdot-', from(() => import('@/app/api/cctv/wisconsin'), 'fetchWisconsinCameras')],
  ['ottawa-muni-', fetchOttawa],
  ['itd-', from(() => import('@/app/api/cctv/idaho'), 'fetchIdahoCameras')],
  ['york-', from(() => import('@/app/api/cctv/york-region'), 'fetchYorkRegionCameras')],
  ['deldot-', from(() => import('@/app/api/cctv/delaware'), 'fetchDelawareCameras')],
  ['ne511-', from(() => import('@/app/api/cctv/newengland'), 'fetchNewEnglandCameras')],
  ['tor-open-', fetchToronto],
  ['scot-', from(() => import('@/app/api/cctv/scotland'), 'fetchScotlandCameras')],
  ['nedot-', from(() => import('@/app/api/cctv/cars-graphql'), 'fetchNebraskaCameras')],
  ['qld-', from(() => import('@/app/api/cctv/queensland'), 'fetchQueenslandCameras')],
  ['calgary-', from(() => import('@/app/api/cctv/calgary'), 'fetchCalgaryCameras')],
  ['arlington-', from(() => import('@/app/api/cctv/arlington'), 'fetchArlingtonCameras')],
  ['dirce-', france],
  ['direst-', france],
  ['lyon-', france],
  ['fr06-', inforoute],
  ['fr67-', inforoute],
  ['fr21-', inforoute],
  ['fr11-', inforoute],
  ['fr57-', inforoute],
  ['nl-rws-', from(() => import('@/app/api/cctv/netherlands'), 'fetchNetherlandsCameras')],
  ['bizkaia-', from(() => import('@/app/api/cctv/basque'), 'fetchBasqueCameras')],
  ['madrid-', from(() => import('@/app/api/cctv/madrid'), 'fetchMadridCameras')],
  ['ndot-', from(() => import('@/app/api/cctv/nevada'), 'fetchNevadaCameras')],
  ['modot-', from(() => import('@/app/api/cctv/missouri'), 'fetchMissouriCameras')],
  ['ladotd-', from(() => import('@/app/api/cctv/louisiana'), 'fetchLouisianaCameras')],
  ['iadot-', from(() => import('@/app/api/cctv/iowa'), 'fetchIowaCameras')],
  ['lexky-', from(() => import('@/app/api/cctv/lexington'), 'fetchLexingtonCameras')],
  ['austin-', from(() => import('@/app/api/cctv/austin'), 'fetchAustinCameras')],
  ['sin-', from(() => import('@/app/api/cctv/singapore'), 'fetchSingaporeCameras')],
  ['lu-cita-', from(() => import('@/app/api/cctv/luxembourg'), 'fetchLuxembourgCameras')],
  ['gr-aodos-', from(() => import('@/app/api/cctv/greece'), 'fetchGreeceCameras')],
  ['njta-', from(() => import('@/app/api/cctv/new-jersey'), 'fetchNewJerseyCameras')],
  ['ct511-', from(() => import('@/app/api/cctv/connecticut'), 'fetchConnecticutCameras')],
  ['ncdot-', from(() => import('@/app/api/cctv/northcarolina'), 'fetchNorthCarolinaCameras')],
  ['fdot-', from(() => import('@/app/api/cctv/florida'), 'fetchFloridaCameras')],
  ['gdot-', from(() => import('@/app/api/cctv/georgia'), 'fetchGeorgiaCameras')],
  ['tii-', from(() => import('@/app/api/cctv/cars-graphql'), 'fetchIrelandCameras')],
  ['cal-', from(() => import('@/app/api/cctv/caltrans'), 'fetchCaltransCameras')],
  ['al-', from(() => import('@/app/api/cctv/alabama'), 'fetchAlabamaCameras')],
  ['ab-', from(() => import('@/app/api/cctv/alberta'), 'fetchAlbertaCameras')],
  ['ak-', from(() => import('@/app/api/cctv/alaska'), 'fetchAlaskaCameras')],
  ['is-', from(() => import('@/app/api/cctv/iceland'), 'fetchIcelandCameras')],
  ['lt-', from(() => import('@/app/api/cctv/lithuania'), 'fetchLithuaniaCameras')],
  ['nm-', from(() => import('@/app/api/cctv/new-mexico'), 'fetchNewMexicoCameras')],
  ['ee-', from(() => import('@/app/api/cctv/estonia'), 'fetchEstoniaCameras')],
  ['nz-', from(() => import('@/app/api/cctv/newzealand'), 'fetchNewZealandCameras')],
  ['ms-', from(() => import('@/app/api/cctv/mississippi'), 'fetchMississippiCameras')],
  ['wv-', from(() => import('@/app/api/cctv/west-virginia'), 'fetchWestVirginiaCameras')],
  ['sd-', from(() => import('@/app/api/cctv/iteris-atis'), 'fetchSouthDakotaCameras')],
  ['mt-', from(() => import('@/app/api/cctv/iteris-atis'), 'fetchMontanaCameras')],
  ['mb-', canada511],
  ['nb-', canada511],
  ['ns-', canada511],
  ['yt-', canada511],
  ['sk-', canada511],
  ['pe-', canada511],
  ['nl-', canada511],
];

const ORDERED = [...PREFIXES].sort((a, b) => b[0].length - a[0].length);

/** The prefix whose source owns this id, or null when none does. */
export function prefixFor(id: string): string | null {
  return ORDERED.find(([prefix]) => id.startsWith(prefix))?.[0] ?? null;
}

function unavailable(message: string): Error {
  const err = new Error(message);
  err.name = 'SourceUnavailable';
  return err;
}

/**
 * The cameras from the one source this id belongs to.
 *
 * Null when the id matches no source. Throws SourceUnavailable when that
 * source does not answer inside the budget, so the caller can say "try
 * again" instead of "no such camera".
 */
export async function loadCamerasForId(id: string): Promise<unknown[] | null> {
  const prefix = prefixFor(id);
  if (!prefix) return null;
  const fetchSource = ORDERED.find(([name]) => name === prefix)?.[1];
  if (!fetchSource) return null;

  const job = fetchSource().then(
    list => ({ ok: true as const, list }),
    (err: unknown) => ({ ok: false as const, err }),
  );
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<{ ok: false; err: Error }>(resolve => {
    timer = setTimeout(() => resolve({ ok: false, err: unavailable('The camera source did not answer in time') }), LOOKUP_BUDGET_MS);
  });
  try {
    const result = await Promise.race([job, timeout]);
    if (!result.ok) {
      const err = result.err;
      if (err instanceof Error && err.name === 'SourceUnavailable') throw err;
      throw unavailable('The camera source did not answer');
    }
    if (!Array.isArray(result.list) || result.list.length === 0) throw unavailable('The camera source did not answer');
    return result.list;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchDriveBc(): Promise<unknown[]> {
  const res = await stealthFetch('https://www.drivebc.ca/api/webcams/', { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`DriveBC HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  const cams = [];
  for (const cam of data) {
    if (!cam?.location?.coordinates || !cam?.links?.imageDisplay) continue;
    const [lng, lat] = cam.location.coordinates;
    cams.push({
      id: `bc-cam-${cam.id}`, lat, lng,
      name: cam.name || cam.caption || 'BC Highway Camera',
      city: 'British Columbia', country: 'Canada',
      feed_url: `https://www.drivebc.ca${cam.links.imageDisplay}`,
      source: 'DriveBC',
    });
  }
  return cams;
}

async function fetchTfL(): Promise<unknown[]> {
  const res = await stealthFetch('https://api.tfl.gov.uk/Place/Type/JamCam', { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`TfL HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.flatMap((cam: { id?: string; lat?: number; lon?: number; commonName?: string; additionalProperties?: Array<{ key?: string; value?: string }> }) => {
    if (!cam?.lat || !cam?.lon || !cam.id) return [];
    const img = cam.additionalProperties?.find(p => p.key === 'imageUrl')?.value;
    const camId = cam.id.replace('JamCams_', '');
    return [{
      id: `tfl-${cam.id}`, lat: cam.lat, lng: cam.lon,
      name: cam.commonName || 'London JamCam', city: 'London', country: 'UK',
      feed_url: img || `https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/${camId}.jpg`,
      source: 'TfL',
    }];
  });
}

async function fetchOttawa(): Promise<unknown[]> {
  const res = await stealthFetch('https://traffic.ottawa.ca/beta/camera_list', { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Ottawa HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.flatMap((cam: { id?: string | number; latitude?: number; longitude?: number; description?: string; number?: string | number }) => {
    if (!cam?.latitude || !cam?.longitude || cam.id == null) return [];
    return [{
      id: `ottawa-muni-${cam.id}`, lat: cam.latitude, lng: cam.longitude,
      name: cam.description || 'Ottawa Traffic Camera', city: 'Ottawa', country: 'Canada',
      feed_url: `https://traffic.ottawa.ca/map/camera?id=${cam.number || cam.id}`,
      source: 'City of Ottawa',
    }];
  });
}

async function fetchToronto(): Promise<unknown[]> {
  const res = await stealthFetch('https://ckan0.cf.opendata.inter.prod-toronto.ca/dataset/a3309088-5fd4-4d34-8297-77c8301840ac/resource/4a568300-c7f8-496d-b150-dff6f5dc6d4f/download/traffic-camera-list-4326.geojson', { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Toronto HTTP ${res.status}`);
  const data = await res.json();
  const features = Array.isArray(data?.features) ? data.features : [];
  return features.flatMap((feature: { geometry?: { coordinates?: unknown }; properties?: { REC_ID?: string | number; IMAGEURL?: string; MAINROAD?: string; CROSSROAD?: string } }) => {
    let coords = feature.geometry?.coordinates;
    if (Array.isArray(coords) && Array.isArray(coords[0])) coords = coords[0];
    const p = feature.properties;
    if (!Array.isArray(coords) || !p?.IMAGEURL || p.REC_ID == null) return [];
    return [{
      id: `tor-open-${p.REC_ID}`, lat: coords[1], lng: coords[0],
      name: `${p.MAINROAD} / ${p.CROSSROAD}`, city: 'Toronto', country: 'Canada',
      feed_url: p.IMAGEURL, source: 'City of Toronto',
    }];
  });
}

async function fetchQuebec511(): Promise<unknown[]> {
  const res = await stealthFetch('https://ws.mapserver.transports.gouv.qc.ca/swtq?service=wfs&version=2.0.0&request=getfeature&typename=ms:infos_cameras&outfile=Camera&srsname=EPSG:4326&outputformat=geojson', { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Quebec 511 HTTP ${res.status}`);
  const data = await res.json();
  const features = Array.isArray(data?.features) ? data.features : [];
  return features.flatMap((feature: { geometry?: { coordinates?: number[] }; properties?: { IDEcamera?: string | number; DescriptionLocalisationEn?: string; DescriptionLocalisationFr?: string; NomRegionDiffusion?: string; URL_FLUX_DONNEE?: string } }) => {
    const coords = feature.geometry?.coordinates;
    const p = feature.properties;
    if (!coords || !p?.IDEcamera) return [];
    const stream = p.URL_FLUX_DONNEE
      ? p.URL_FLUX_DONNEE.replace('FenetreVideo.html', 'camera.ashx') + '&format=mp4'
      : `https://www.quebec511.info/Carte/Fenetres/camera.ashx?id=${p.IDEcamera}&format=mp4`;
    return [{
      id: `quebec511-${p.IDEcamera}`, lat: coords[1], lng: coords[0],
      name: p.DescriptionLocalisationEn || p.DescriptionLocalisationFr || 'Quebec 511 Camera',
      city: p.NomRegionDiffusion || 'Quebec', country: 'Canada',
      stream_url: stream, stream_type: 'mp4', source: 'Quebec 511',
    }];
  });
}
