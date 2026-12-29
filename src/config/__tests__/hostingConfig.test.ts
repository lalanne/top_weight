// Spec 010: the web app deploys to its own Firebase Hosting site.
const firebase = require('../../../firebase.json');
const pkg = require('../../../package.json');

describe('Firebase Hosting (spec 010)', () => {
  const hosting = firebase.hosting;

  it('serves the web export from dist/ as a single-page app', () => {
    expect(hosting.public).toBe('dist');
    expect(hosting.rewrites).toEqual([{ source: '**', destination: '/index.html' }]);
  });

  it('deploys to its own site through the "app" target, not the marketing site', () => {
    expect(hosting.target).toBe('app');
  });

  it('never caches index.html, and caches the hashed bundles for a year', () => {
    const header = (source: string) =>
      hosting.headers.find((h: { source: string }) => h.source === source)?.headers[0];
    expect(header('/index.html')).toEqual({
      key: 'Cache-Control',
      value: 'no-cache, no-store, must-revalidate',
    });
    expect(header('**/*.@(js|css)')?.value).toMatch(/max-age=31536000, immutable/);
  });

  it('has one command that builds and deploys the web app', () => {
    expect(pkg.scripts['deploy:web']).toBe(
      'expo export -p web && firebase deploy --only hosting:app',
    );
  });
});

describe('.firebaserc', () => {
  it('points the Firebase CLI at the top-weight project', () => {
    const { readFileSync } = require('fs');
    const { join } = require('path');
    const rc = JSON.parse(readFileSync(join(__dirname, '..', '..', '..', '.firebaserc'), 'utf8'));
    expect(rc.projects).toEqual({ default: 'top-weight' });
  });
});
