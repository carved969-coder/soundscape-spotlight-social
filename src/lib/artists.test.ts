import { describe, expect, it } from "vitest";
import { artistForTrack, sameArtist, toggleArtistFollow } from "./artists";
import { channelProfileFromData, parseYouTubeData, tracksFromYouTube } from "./youtube-data.server";
import { accountDataSchema } from "./account-data";

const artist = { id: "UC_kRDKYrUlrbtrSiyu5Tflg", name: "Daft Punk", avatar: "https://example.com/avatar.jpg" };
const renderer = { videoId: "song-id", title: { runs: [{ text: "Get Lucky" }] }, lengthText: { simpleText: "4:09" },
  ownerText: { runs: [{ text: artist.name, navigationEndpoint: { browseEndpoint: { browseId: artist.id } } }] },
  channelThumbnailSupportedRenderers: { channelThumbnailWithLinkRenderer: { thumbnail: { thumbnails: [{ url: artist.avatar }] } } },
};
describe("Artist following", () => {
  it("follows once and unfollows the same artist", () => {
    expect(toggleArtistFollow([], artist)).toEqual([artist]);
    expect(toggleArtistFollow([artist], artist)).toEqual([]);
  });
  it("keeps different channel identities separate even when names match", () => {
    const other = { ...artist, id: "UC_anotherChannel" };
    expect(sameArtist(artist, other)).toBe(false);
    expect(toggleArtistFollow([artist], other)).toEqual([artist, other]);
  });
  it("recognizes old name-only follows without duplicating them", () => {
    expect(toggleArtistFollow([{ ...artist, id: "name:daft punk", name: "daft punk" }], artist)).toEqual([]);
  });
  it("links both new and legacy saved songs to artist pages", () => {
    const track = { id: "song", title: "Song", artist: artist.name, thumb: "", duration: "4:00" };
    expect(artistForTrack(track).id).toBe("name:Daft Punk");
    expect(artistForTrack({ ...track, artistId: artist.id, artistThumb: artist.avatar })).toEqual(artist);
  });
  it("preserves following and channel metadata in account saves and defaults old accounts safely", () => {
    const value = { profile: { name: "Listener", handle: "listener", bio: "", location: "", avatar: "", banner: "", accent: "", spotlight: null }, likes: [], reposts: [], history: [], playlists: [] };
    expect(accountDataSchema.parse(value).following).toEqual([]);
    expect(accountDataSchema.parse({ ...value, following: [artist] }).following).toEqual([artist]);
  });
});
describe("Real YouTube artist metadata", () => {
  it("extracts stable channel IDs and artist photos from music results", () => {
    expect(tracksFromYouTube({ contents: [{ videoRenderer: renderer }] })[0]).toMatchObject({ artist: artist.name, artistId: artist.id, artistThumb: artist.avatar });
  });
  it("attributes channel-owned videos without bylines to the actual profile", () => {
    const { ownerText: _owner, channelThumbnailSupportedRenderers: _thumbnail, ...video } = renderer;
    expect(tracksFromYouTube({ gridVideoRenderer: video }, artist)[0]).toMatchObject({ artist: artist.name, artistId: artist.id });
  });
  it("does not invent descriptions or inflate the catalog with duplicate songs", () => {
    const data = { metadata: { channelMetadataRenderer: { title: artist.name } }, contents: [{ videoRenderer: renderer }, { videoRenderer: renderer }] };
    const profile = channelProfileFromData(data, artist.id);
    expect(profile.description).toBe(""); expect(profile.tracks).toHaveLength(1);
    expect(profile.channelUrl).toBe(`https://www.youtube.com/channel/${artist.id}`);
  });
  it("parses real page data and reports missing profiles", () => {
    expect(parseYouTubeData('<script>var ytInitialData = {"contents":[]};</script>')).toEqual({ contents: [] });
    expect(() => channelProfileFromData({}, artist.id)).toThrow();
  });
});