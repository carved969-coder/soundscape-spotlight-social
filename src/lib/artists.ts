import type { Track } from "./youtube.functions";

export type Artist = { id: string; name: string; avatar: string };
export type ArtistProfile = Artist & { description: string; banner: string; tracks: Track[]; channelUrl: string; notice: string };

export function artistForTrack(track: Track): Artist {
  return { id: track.artistId || `name:${track.artist.trim()}`, name: track.artist, avatar: track.artistThumb || "" };
}

export function sameArtist(a: Artist, b: Artist) {
  if (a.id === b.id) return true;
  // Older saved songs lack channel IDs. Match their name only to a name-based entry.
  return (a.id.startsWith("name:") || b.id.startsWith("name:")) &&
    a.name.trim().toLocaleLowerCase() === b.name.trim().toLocaleLowerCase();
}

export function toggleArtistFollow(following: Artist[], artist: Artist) {
  return following.some((item) => sameArtist(item, artist))
    ? following.filter((item) => !sameArtist(item, artist))
    : [...following, artist];
}