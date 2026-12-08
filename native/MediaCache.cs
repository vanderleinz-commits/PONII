using System;

// A metadata notification can arrive before Spotify has published the next track.
// Retain the last complete track briefly, then expire it rather than showing it forever.
class MediaCache {
    public string Title = "", Artist = "", Album = "", Artwork = "";
    public bool Pending;
    public long NextArtworkAttempt;
    long missingSince = -1;
    string key = "";
    public bool Observe(string title, string artist, string album, long now) {
        if (String.IsNullOrWhiteSpace(title)) {
            Pending = true;
            if (missingSince < 0) missingSince = now;
            if (now - missingSince >= 8000) ClearTrack();
            return false;
        }
        title = title ?? ""; artist = artist ?? ""; album = album ?? "";
        var nextKey = title + "\u001f" + artist + "\u001f" + album;
        var changed = nextKey != key;
        if (changed) { Artwork = ""; NextArtworkAttempt = 0; }
        key = nextKey; Title = title; Artist = artist; Album = album;
        Pending = false; missingSince = -1;
        return changed;
    }
    void ClearTrack() { Title = Artist = Album = Artwork = key = ""; NextArtworkAttempt = 0; }
    public void Reset() { ClearTrack(); Pending = false; missingSince = -1; }
}
