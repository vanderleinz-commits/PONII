using System;
class MediaCacheTests {
    static void Check(bool value, string message) { if (!value) throw new Exception(message); }
    static void Main() {
        var cache = new MediaCache();
        Check(cache.Observe("A", "Artist", "Album", 0), "first track must load artwork");
        cache.Artwork = "cover A";
        Check(!cache.Observe("", "", "", 100), "empty transition isn't a new track");
        Check(cache.Title == "A" && cache.Artwork == "cover A" && cache.Pending, "transient empty data erased the song");
        Check(cache.Observe("B", "Artist B", "Album B", 300), "next track not detected");
        Check(cache.Title == "B" && cache.Artwork == "" && !cache.Pending, "new title and old artwork were mixed");
        cache.Artwork = "cover B";
        Check(!cache.Observe("B", "Artist B", "Album B", 1000), "unchanged track reloads cover");
        Check(cache.Artwork == "cover B", "cached cover lost");
        cache.Observe("", "", "", 2000); cache.Observe("", "", "", 9999);
        Check(cache.Title == "B", "grace period ended early");
        cache.Observe("", "", "", 10000);
        Check(cache.Title == "" && cache.Artwork == "", "stale song never expires");
        Check(cache.Observe("C", "Artist C", "Album C", 12000) && !cache.Pending, "no recovery after empty metadata without another event");
        cache.Reset(); Check(cache.Title == "" && !cache.Pending, "disconnect retained metadata");
        Console.WriteLine("PASS: A -> empty -> B -> repeated B -> expired empty -> C, artwork invalidation and disconnect reset.");
    }
}
