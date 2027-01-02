// Public sites watched by .github/workflows/production-smoke.yml.
// `text` must appear in the served HTML. `source` is the file on main that the live page must equal.
// `noindex` sites are kept out of search engines by the owner; every listed page must say so.
const raw = (repo, file) => `https://raw.githubusercontent.com/alexlford/${repo}/main/${file}`;
const adventures = 'https://adventures.alexlford.com';
const section = (path, title, text) => ({ path, title, text });

export const sites = [
  {
    origin: adventures,
    noindex: true,
    pages: [
      { ...section('/', 'Adventure Passport', 'reminisce'), source: raw('adventure-map', 'index.html') },
      section('/explore', 'Explore', 'Choose a chapter'),
      section('/map', 'Adventure Map', 'id="map"'),
      section('/timeline', 'Timeline', 'An outdoor life'),
      { ...section('/races', 'Races', 'Miles with a finish line'), source: raw('adventure-map', 'races.html') },
      section('/skiing', 'Alpine Skiing', 'Seasons on snow'),
      section('/nordic', 'Nordic Skiing', 'Long days on skinny skis'),
      section('/mtb', 'Mountain Biking', 'Trail days'),
      section('/summits', 'Summits', 'High points'),
      section('/stories', 'Stories', 'worth remembering'),
      section('/world-majors', 'World Marathon Majors', 'marathon journey'),
      section('/record/2015-04-25-illinois-marathon/', 'Illinois Marathon', 'record-renderer.js')
    ],
    files: [
      { path: '/sitemap.xml', text: '<loc>', source: raw('adventure-map', 'sitemap.xml') },
      { path: '/robots.txt', text: 'Sitemap:' },
      { path: '/data/race-history.json', text: '{', source: raw('adventure-map', 'data/race-history.json') }
    ]
  },
  {
    origin: 'https://sports.alexlford.com',
    noindex: true,
    pages: [{ ...section('/', 'Sports Passport', 'Passport'), source: raw('sports-passport', 'index.html') }, section('/venues/', 'Venue Profiles', 'venue'), section('/venue-map.html', 'Venue Map', 'id="map"')],
    files: [{ path: '/sitemap.xml', text: '<loc>' }, { path: '/robots.txt', text: 'Sitemap:' }]
  },
  {
    origin: 'https://work.alexlford.com',
    noindex: true,
    pages: [{ ...section('/', 'Work Passport', 'radar and space systems'), source: raw('work-passport', 'index.html') }],
    files: []
  },
  {
    // Culture publishes only reviewed releases, so main is allowed to be ahead of the live site.
    origin: 'https://culture.alexlford.com',
    noindex: true,
    pages: [section('/', 'Culture Passport', 'remembering'), section('/map.html', 'Culture Passport', 'id="main"')],
    files: []
  },
  {
    origin: 'https://alexlford.github.io',
    noindex: true,
    httpRedirect: false,
    pages: [{ ...section('/life-map/', 'Life Map', 'id="map"'), source: raw('life-map', 'index.html') }],
    files: []
  },
  {
    origin: 'https://www.alexlford.com',
    pages: [section('/', 'Alex Ford', 'Alex Ford'), section('/about', 'About', 'Alex Ford')],
    files: [{ path: '/sitemap.xml', text: '<loc>' }]
  },
  {
    origin: 'https://alexlford.com',
    pages: [{ ...section('/', 'Alex Ford', 'Alex Ford'), final: 'https://www.alexlford.com/' }],
    files: []
  }
];

export const maps = [
  { url: `${adventures}/map`, markers: '.leaflet-marker-icon, path.leaflet-interactive', leaflet: true },
  { url: 'https://sports.alexlford.com/venue-map.html', markers: '.venue-marker', leaflet: true },
  { url: 'https://culture.alexlford.com/map.html', markers: '.leaflet-marker-icon', leaflet: true },
  { url: 'https://alexlford.github.io/life-map/', markers: '.marker' }
];
