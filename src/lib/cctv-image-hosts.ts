/**
 * Dedicated camera hosts whose public stills are a JPEG or PNG with no login.
 *
 * Each one was checked against a live snapshot URL. Shared storage and open
 * image proxies stay off this list: the camera proxy answers on OSIRIS's own
 * origin, so a host anyone can publish to must not be allowed. A host here
 * has to be on the proxy's allowlist too.
 */
export const SNAPSHOT_HOSTS = [
  // IBI / Iteris 511 sites. /map/Cctv/<image id> is the JPEG itself.
  'www.511pa.com',
  '511on.ca',
  'prod-ut.ibi511.com',
  'az511.gov',
  '511.idaho.gov',
  '511.alberta.ca',
  '511.alaska.gov',
  'newengland511.org',
  'ctroads.org',
  '511wi.gov',
  '511la.org',
  '511.gnb.ca',
  '511.novascotia.ca',
  '511nl.ca',
  'www.manitoba511.ca',
  'hotline.gov.sk.ca',
  '511yukon.ca',
  '511.gov.pe.ca',
  'www.i-traffic.co.za',
  // Other public still hosts, one operator each.
  'cam.river.go.jp',
  'webcams2.asfinag.at',
  'images.wsdot.wa.gov',
  'api.trafikinfo.trafikverket.se',
  'tripcheck.com',
  'itscameras.dot.state.oh.us',
  'www.drivebc.ca',
  'cwwp2.dot.ca.gov',
  'tdcctv.data.one.gov.hk',
  'weathercam.digitraffic.fi',
  'micamerasimages.net',
  'api.algotraffic.com',
  'www.vegagerdin.is',
  'traffic.houstontranstar.org',
  'traffic.ottawa.ca',
  'ww5.yorkmaps.ca',
  'public.carsprogram.org',
  'opendata.toronto.ca',
  'dot511.nebraska.gov',
  'www.kcscout.net',
  'cameras.qldtraffic.qld.gov.au',
  'irecam.carsprogram.org',
  'kscam.carsprogram.org',
  'cocam.carsprogram.org',
  'trafficcam.calgary.ca',
  'sd.cdn.iteris-atis.com',
  'mt.cdn.iteris-atis.com',
  'www.inforoutes06.fr',
  'inforoute.alsace.eu',
  'webcam.dir-est.fr',
];

const HOSTS = new Set(SNAPSHOT_HOSTS);

/** True when this hostname is a dedicated camera-still host, or a subdomain of one. */
export function isSnapshotHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (HOSTS.has(host)) return true;
  return SNAPSHOT_HOSTS.some(listed => host.endsWith('.' + listed));
}
