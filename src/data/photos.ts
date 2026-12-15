// Photography gallery. To add a photo: put the file in public/img/photos/ and add a line below.
// Photos show in this order. Keep each file under ~500 KB (JPEG, ~1600px on the long side) so the page stays fast.

export interface Photo {
  src: string; // path under public/, e.g. '/img/photos/pittsburgh.jpg'
  alt: string; // what the photo shows, for screen readers
  caption?: string; // optional line under the photo
}

export const photos: Photo[] = [
  // { src: '/img/photos/pittsburgh.jpg', alt: 'Pittsburgh skyline at dusk from Mount Washington', caption: 'Pittsburgh, 2026' },
];
