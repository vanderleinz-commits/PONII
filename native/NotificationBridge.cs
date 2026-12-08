using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Windows.UI.Notifications;
using Windows.UI.Notifications.Management;

[assembly: System.Reflection.AssemblyTitle("Ponii Notifications")]
[assembly: System.Reflection.AssemblyProduct("Ponii")]
[assembly: System.Reflection.AssemblyVersion("2.3.0.0")]

// Windows' permission-gated notification API only. No database, hooks, or network.
class NotificationBridge {
    static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = 128000 };
    static readonly object OutputLock = new object();
    static readonly HashSet<string> Seen = new HashSet<string>();
    static readonly Queue<string> SeenOrder = new Queue<string>();
    static bool permissionCompleted;
    static Form permissionHost;

    static void Send(object value) { lock(OutputLock) { Console.WriteLine(Json.Serialize(value)); Console.Out.Flush(); } }
    static string Text(string value, int limit) {
        if (String.IsNullOrEmpty(value)) return "";
        var b = new StringBuilder();
        foreach (var c in value) { if (!Char.IsControl(c) || c == '\n' || c == '\t') b.Append(c); if (b.Length >= limit) break; }
        return b.ToString().Trim();
    }
    static void Status(string status, Exception error = null) {
        Send(new { type = "status", status = status, code = error == null ? "" : "0x" + error.HResult.ToString("X8") });
    }
    static string Access(UserNotificationListenerAccessStatus value) {
        return value == UserNotificationListenerAccessStatus.Allowed ? "ready" : value == UserNotificationListenerAccessStatus.Denied ? "denied" : "permission-required";
    }
    static void ClosePermissionHost() {
        permissionCompleted = true;
        if (permissionHost != null && !permissionHost.IsDisposed) { permissionHost.Hide(); permissionHost.Close(); }
    }
    static void Remember(string key) {
        if (!Seen.Add(key)) return;
        SeenOrder.Enqueue(key);
        while (SeenOrder.Count > 2048) Seen.Remove(SeenOrder.Dequeue());
    }
    static async Task<T> Limited<T>(Task<T> task) {
        if (await Task.WhenAny(task, Task.Delay(10000)) != task) throw new TimeoutException();
        return await task;
    }
    static async Task<string> Logo(Windows.UI.Notifications.UserNotification notification) {
        try {
            var reference=notification.AppInfo.DisplayInfo.GetLogo(new Windows.Foundation.Size(32,32));
            using(var stream=await Limited(System.WindowsRuntimeSystemExtensions.AsTask(reference.OpenReadAsync()))) {
                if(stream.Size<8||stream.Size>32768)return "";
                using(var reader=new Windows.Storage.Streams.DataReader(stream)) {
                    uint loaded=await Limited(System.WindowsRuntimeSystemExtensions.AsTask(reader.LoadAsync((uint)stream.Size)));
                    if(loaded!=stream.Size)return "";
                    var bytes=new byte[loaded];reader.ReadBytes(bytes);
                    if(bytes[0]!=137||bytes[1]!=80||bytes[2]!=78||bytes[3]!=71||bytes[4]!=13||bytes[5]!=10||bytes[6]!=26||bytes[7]!=10)return "";
                    return "data:image/png;base64,"+Convert.ToBase64String(bytes);
                }
            }
        } catch { return ""; }
    }
    static async Task Run(bool requestAccess) {
        UserNotificationListener listener;
        try { listener = UserNotificationListener.Current; }
        catch (Exception error) { ClosePermissionHost(); Status("unavailable", error); return; }
        UserNotificationListenerAccessStatus access;
        try {
            access = listener.GetAccessStatus();
            // Reaching this branch requires an explicit setting-button action.
            // This method remains on the STA Windows Forms UI apartment.
            if (requestAccess && access != UserNotificationListenerAccessStatus.Allowed)
                access = await System.WindowsRuntimeSystemExtensions.AsTask(listener.RequestAccessAsync());
        } catch (Exception error) { ClosePermissionHost(); Status("unavailable", error); return; }
        ClosePermissionHost();
        if (access != UserNotificationListenerAccessStatus.Allowed) { Status(Access(access)); return; }

        bool baseline = true;
        var began = DateTimeOffset.UtcNow;
        while (true) {
            try {
                access = listener.GetAccessStatus();
                if (access != UserNotificationListenerAccessStatus.Allowed) { Status(Access(access)); return; }
                // The foreground NotificationChanged event is unreliable in some
                // unpackaged Windows versions; serialize lightweight polling.
                var notifications = await Limited(System.WindowsRuntimeSystemExtensions.AsTask(listener.GetNotificationsAsync(NotificationKinds.Toast)));
                // Bound snapshot work and memory even if the notification center
                // contains an unusually large backlog. All applications remain
                // eligible; only the newest entries are examined per snapshot.
                foreach (var notification in notifications.OrderByDescending(n => n.CreationTime).Take(512).OrderBy(n => n.CreationTime).ThenBy(n => n.Id)) {
                    try {
                        var key = notification.Id + ":" + notification.CreationTime.UtcDateTime.Ticks;
                        if (Seen.Contains(key)) continue;
                        Remember(key);
                        // First snapshot is a baseline, never replay old messages.
                        // The date guard also prevents old messages reappearing
                        // if a large notification center exceeds the seen cache.
                        if (baseline || notification.CreationTime < began) continue;
                        var visual = notification.Notification.Visual;
                        var binding = visual.GetBinding(KnownNotificationBindings.ToastGeneric) ?? visual.Bindings.FirstOrDefault();
                        var elements = binding == null ? null : binding.GetTextElements();
                        var title = elements == null ? "" : Text(elements.FirstOrDefault() == null ? "" : elements.First().Text, 512);
                        var body = elements == null ? "" : Text(String.Join("\n", elements.Skip(1).Select(element => element.Text)), 2000);
                        if (title.Length == 0 && body.Length == 0) title = "New notification";
                        string appName = "Windows app", appId = "";
                        try { appId = Text(notification.AppInfo.AppUserModelId, 200); } catch { }
                        try { var displayName = Text(notification.AppInfo.DisplayInfo.DisplayName, 160); if (displayName.Length > 0) appName = displayName; } catch { }
                        Send(new { type = "notification", id = key, appName = appName, appId = appId, title = title, body = body, icon = await Logo(notification), time = notification.CreationTime.ToUnixTimeMilliseconds() });
                    } catch { /* One malformed app toast must not stop the listener. */ }
                }
                if (baseline) { baseline = false; Status("ready"); }
            } catch (Exception error) {
                // Do not start another request after a timeout: the original
                // WinRT operation may still be pending. The parent may retry.
                Status("error", error); return;
            }
            await Task.Delay(2000);
        }
    }
    [STAThread]
    static int Main(string[] args) {
        Console.OutputEncoding = new UTF8Encoding(false);
        Console.InputEncoding = new UTF8Encoding(false);
        int parentId;
        if (args.Length < 1 || args.Length > 3 || !Int32.TryParse(args[0], out parentId)) return 2;
        if(args.Length==3 && args[1]=="--open-app") {
            try {
                var id=args[2];
                if(!System.Text.RegularExpressions.Regex.IsMatch(id,@"^[A-Za-z0-9_.!{} -]{1,200}$")||id!=id.Trim())return 2;
                // Parse the registered AppsFolder entry; never execute a raw path or URI.
                dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application"));
                dynamic folder=shell.NameSpace("shell:AppsFolder");
                dynamic entry=folder.ParseName(id);
                if(entry==null){Send(new {type="activation",ok=false});return 1;}
                entry.InvokeVerb("open");Send(new {type="activation",ok=true});return 0;
            } catch { Send(new {type="activation",ok=false});return 1; }
        }
        if(args.Length>2)return 2;
        bool probe = args.Length == 2 && args[1] == "--probe";
        bool request = args.Length == 2 && args[1] == "--request-access";
        if (args.Length == 2 && !probe && !request) return 2;
        try {
            var parent = Process.GetProcessById(parentId);
            parent.EnableRaisingEvents = true;
            parent.Exited += (s, e) => Environment.Exit(0);
            if (parent.HasExited) return 0;
            if (probe) {
                // Probe checks only API/permission status, never notification data.
                try { Status(Access(UserNotificationListener.Current.GetAccessStatus())); }
                catch (Exception error) { Status("unavailable", error); }
                return 0;
            }
            Task.Run(() => { while (Console.ReadLine() != null) {} Environment.Exit(0); });
            SynchronizationContext.SetSynchronizationContext(new WindowsFormsSynchronizationContext());
            var heartbeat = new System.Windows.Forms.Timer { Interval = 10000 };
            heartbeat.Tick += (s, e) => Send(new { type = "heartbeat" });
            heartbeat.Start();
            int exitCode = 0;
            Action start = () => {
                Run(request).ContinueWith(task => {
                    if (task.IsFaulted) { ClosePermissionHost(); Status("error", task.Exception.GetBaseException()); exitCode = 1; }
                    Application.ExitThread();
                }, TaskScheduler.FromCurrentSynchronizationContext());
            };
            if (request) {
                permissionHost = new Form { Text = "Ponii · Windows notifications", Width = 420, Height = 138, StartPosition = FormStartPosition.CenterScreen, FormBorderStyle = FormBorderStyle.FixedDialog, MaximizeBox = false, MinimizeBox = false };
                permissionHost.Controls.Add(new Label { Text = "Requesting Windows notification access…", Dock = DockStyle.Fill, TextAlign = System.Drawing.ContentAlignment.MiddleCenter });
                permissionHost.Shown += (s, e) => start();
                permissionHost.FormClosed += (s, e) => { if (!permissionCompleted) { Status("permission-required"); Application.ExitThread(); } };
                permissionHost.Show();
            } else start();
            Application.Run();
            heartbeat.Stop(); heartbeat.Dispose();
            return exitCode;
        } catch (Exception error) { Status("unavailable", error); return 1; }
    }
}
