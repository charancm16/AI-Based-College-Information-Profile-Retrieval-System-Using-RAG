import type { CampusPhoto } from '../types/college';

/**
 * Relative asset paths resolved against Vite's assets pipeline.
 * All image descriptions are authored from direct inspection of the source campus assets.
 */
export const CAMPUS_GALLERY_ITEMS: CampusPhoto[] = [
  {
    id: 'front-plaza',
    sourceFile: 'FV.png',
    zone: 'Main Entrance & Central Plaza',
    title: 'Main Approach & Academic Hub',
    subtitle: 'Symmetrical Boulevard · Central Fountain Plaza',
    caption:
      'Looking down the tree-lined main approach toward the triple-arched limestone entrance inscribed "HIGH TECH ENGINEERING AND TECHNOLOGY", framed by twin glass-skybridge wings and the circular fountain plaza.',
    alt: 'Aerial front elevation of the High Tech Engineering and Technology campus showing the tree-lined entrance boulevard, central circular fountain plaza, and flagship terraced glass-and-limestone academic building',
    desktopWebp: './assets/images/campus-front-plaza-1600.webp',
    desktopJpg: './assets/images/campus-front-plaza-1600.jpg',
    mobileWebp: './assets/images/campus-front-plaza-800.webp',
    mobileJpg: './assets/images/campus-front-plaza-800.jpg',
    heroWebp: './assets/images/campus-front-plaza-hero.webp',
    heroJpg: './assets/images/campus-front-plaza-hero.jpg',
    aspectRatio: '16 / 9',
  },
  {
    id: 'west-dome-sports',
    sourceFile: 'LV.png',
    zone: 'Innovation Dome, Solar Wing & Athletics',
    title: 'West Engineering Wing & Geodesic Dome',
    subtitle: 'Rooftop Solar Array · Innovation Dome · Sports Track',
    caption:
      'Three-quarter view over the solar-paneled engineering laboratories, the geodesic glass conservatory dome, and the full-scale athletic track and outdoor stadium set against the surrounding green hills.',
    alt: 'Aerial view of the west campus wing with rooftop solar panels, the geodesic glass dome, glass skybridges, and the athletic sports track in the background',
    desktopWebp: './assets/images/campus-west-dome-sports-1600.webp',
    desktopJpg: './assets/images/campus-west-dome-sports-1600.jpg',
    mobileWebp: './assets/images/campus-west-dome-sports-800.webp',
    mobileJpg: './assets/images/campus-west-dome-sports-800.jpg',
    aspectRatio: '16 / 9',
  },
  {
    id: 'east-clocktower',
    sourceFile: 'RV.png',
    zone: 'Clock Tower, Skybridges & Quadrangle',
    title: 'East Quadrangle & Landmark Clock Tower',
    subtitle: 'Interconnected Skybridges · Landscaped Student Lawns',
    caption:
      'Golden-hour perspective across the east pedestrian walkways and manicured student lawns toward the limestone clock tower, elevated glass skybridges, and central terraced research complex.',
    alt: 'Aerial perspective of the east HTET campus quadrangle highlighting the landmark clock tower, pedestrian pathways, circular fountain plaza, and interconnected academic buildings',
    desktopWebp: './assets/images/campus-east-clocktower-1600.webp',
    desktopJpg: './assets/images/campus-east-clocktower-1600.jpg',
    mobileWebp: './assets/images/campus-east-clocktower-800.webp',
    mobileJpg: './assets/images/campus-east-clocktower-800.jpg',
    aspectRatio: '16 / 9',
  },
  {
    id: 'back-horizon',
    sourceFile: 'BV.png',
    zone: '300-Acre Panoramic Horizon',
    title: 'Central Complex & Main Gate Corridor',
    subtitle: '300-Acre Urban Campus · Tech Valley Vista',
    caption:
      'Elevated vista from behind the central academic atrium looking straight out through the central fountain, paired academic blocks, and tree-lined boulevard toward the outer campus gate and distant hills.',
    alt: 'Panoramic rear aerial view over the High Tech Engineering and Technology main academic complex looking across the central fountain plaza and main avenue toward the outer campus horizon',
    desktopWebp: './assets/images/campus-back-horizon-1600.webp',
    desktopJpg: './assets/images/campus-back-horizon-1600.jpg',
    mobileWebp: './assets/images/campus-back-horizon-800.webp',
    mobileJpg: './assets/images/campus-back-horizon-800.jpg',
    aspectRatio: '16 / 9',
  },
];

export const HTET_CREST = {
  alt: 'Official crest of High Tech Engineering and Technology depicting a shield with torch, open book, atomic orbital, circuit traces, and precision gears',
  desktopWebp: './assets/images/htet-crest-logo-1600.webp',
  desktopJpg: './assets/images/htet-crest-logo-1600.jpg',
  mobileWebp: './assets/images/htet-crest-logo-800.webp',
  mobileJpg: './assets/images/htet-crest-logo-800.jpg',
};

export const CAMPUS_VIDEO = {
  mp4: './assets/video/campus-aerial-tour.mp4',
  webm: './assets/video/campus-aerial-tour.webm',
  posterJpg: './assets/video/campus-video-poster.jpg',
  posterWebp: './assets/video/campus-video-poster.webp',
  title: 'Aerial Campus Flyover — High Tech Engineering and Technology',
  durationLabel: '00:30',
};
