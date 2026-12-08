using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Management;
using System.Net.NetworkInformation;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;

// One baseline, then event-triggered snapshots. No device serials leave this process.
class DeviceBridge {
  static AutoResetEvent changed = new AutoResetEvent(false);
  static JavaScriptSerializer json = new JavaScriptSerializer();
  static void Emit(object value) { Console.WriteLine(json.Serialize(value)); Console.Out.Flush(); }
  static Dictionary<string, string> Devices() {
    var result = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
    using (var query = new ManagementObjectSearcher("SELECT PNPDeviceID,Name FROM Win32_PnPEntity WHERE Present=True AND (PNPDeviceID LIKE 'USB%' OR PNPDeviceID LIKE 'HID%')"))
    using (var rows = query.Get()) foreach (ManagementObject row in rows) {
      using(row) {
        string id = Convert.ToString(row["PNPDeviceID"]), name = Convert.ToString(row["Name"]);
        if (Regex.IsMatch(id, @"^(USB|HID)\\VID_[0-9A-F]{4}&PID_[0-9A-F]{4}", RegexOptions.IgnoreCase) && !String.IsNullOrWhiteSpace(name)) result[id] = name;
      }
    }
    return result;
  }
  static HashSet<string> Ethernet() {
    return new HashSet<string>(NetworkInterface.GetAllNetworkInterfaces().Where(n => n.NetworkInterfaceType == NetworkInterfaceType.Ethernet && n.OperationalStatus == OperationalStatus.Up).Select(n => n.Id));
  }
  static string Kind(string name) {
    name = name.ToLowerInvariant();
    if (new[]{"controller", "gamepad", "joystick", "xbox", "dualshock", "dualsense"}.Any(name.Contains) && !name.Contains("host controller")) return "controller";
    if (new[]{"storage", "disk", "flash"}.Any(name.Contains)) return "storage";
    if (new[]{"audio", "headset", "speaker", "microphone"}.Any(name.Contains)) return "audio";
    if (new[]{"camera", "webcam", "video"}.Any(name.Contains)) return "camera";
    if (name.Contains("keyboard")) return "keyboard";
    if (name.Contains("mouse")) return "mouse";
    return "usb";
  }
  static void Main(string[] args) {
    Console.OutputEncoding = new UTF8Encoding(false);
    int parent; if (args.Length != 1 || !Int32.TryParse(args[0], out parent)) return;
    new Thread(() => { try { while(Console.ReadLine()!=null) {} } catch {} Environment.Exit(0); }) { IsBackground=true }.Start();
    ManagementEventWatcher watcher = null;
    try {
      var known = Devices(); var network = Ethernet();
      watcher = new ManagementEventWatcher("SELECT * FROM Win32_DeviceChangeEvent");
      watcher.EventArrived += (s,e) => changed.Set(); watcher.Start();
      NetworkChange.NetworkAddressChanged += (s,e) => changed.Set();
      Emit(new { type="ready" });
      int heartbeat = 0;
      while (true) {
        try { if (Process.GetProcessById(parent).HasExited) return; } catch { return; }
        bool dirty = changed.WaitOne(1000);
        if (++heartbeat >= 15) { heartbeat=0; Emit(new { type="heartbeat" }); }
        if (!dirty) continue;
        Thread.Sleep(1100); // Composite devices expose several interfaces in a burst.
        changed.Reset();
        try {
          var current = Devices();
          var additions = current.Where(kv => !known.ContainsKey(kv.Key)).ToList();
          foreach (var group in additions.GroupBy(kv => Regex.Match(kv.Key, @"VID_[0-9A-F]{4}&PID_[0-9A-F]{4}", RegexOptions.IgnoreCase).Value)) {
            var item = group.OrderByDescending(kv => Kind(kv.Value) != "usb").First();
            Emit(new { type="device", name=item.Value, kind=Kind(item.Value), connected=true });
          }
          var removals = known.Where(kv => !current.ContainsKey(kv.Key)).ToList();
          foreach (var group in removals.GroupBy(kv => Regex.Match(kv.Key, @"VID_[0-9A-F]{4}&PID_[0-9A-F]{4}", RegexOptions.IgnoreCase).Value)) {
            // A driver may replace one interface while its sibling remains active.
            if (current.Keys.Any(id => id.IndexOf(group.Key, StringComparison.OrdinalIgnoreCase) >= 0)) continue;
            var item=group.OrderByDescending(kv => Kind(kv.Value) != "usb").First();
            Emit(new {type="device",name=item.Value,kind=Kind(item.Value),connected=false});
          }
          known = current;
          var nextNetwork = Ethernet();
          if (nextNetwork.Except(network).Any()) Emit(new { type="device", name="Kabel Ethernet", kind="ethernet", connected=true });
          if (network.Except(nextNetwork).Any()) Emit(new { type="device", name="Kabel Ethernet", kind="ethernet", connected=false });
          network = nextNetwork;
          Emit(new { type="ready" });
        } catch { Emit(new { type="warning" }); }
      }
    } catch { Emit(new { type="error" }); }
    finally { if (watcher != null) { try { watcher.Stop(); } catch {} watcher.Dispose(); } }
  }
}
