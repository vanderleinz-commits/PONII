using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Web.Script.Serialization;
class IconBridge {
  [DllImport("shell32.dll",CharSet=CharSet.Unicode)]static extern uint ExtractIconEx(string file,int index,IntPtr[] large,IntPtr[] small,uint count);
  [DllImport("user32.dll")]static extern bool DestroyIcon(IntPtr icon);
  static void Main(){
    var json=new JavaScriptSerializer();
    try{
      var input=json.Deserialize<Input>(Console.In.ReadToEnd());var large=new IntPtr[1];var small=new IntPtr[1];string result="";
      if(input!=null && File.Exists(input.path) && input.index>=-100000 && input.index<=100000){
        try{ExtractIconEx(input.path,input.index,large,small,1);var handle=large[0]!=IntPtr.Zero?large[0]:small[0];
          if(handle!=IntPtr.Zero)using(var icon=(Icon)Icon.FromHandle(handle).Clone())using(var bitmap=icon.ToBitmap())using(var bytes=new MemoryStream()){bitmap.Save(bytes,ImageFormat.Png);result="data:image/png;base64,"+Convert.ToBase64String(bytes.ToArray());}
        }finally{if(large[0]!=IntPtr.Zero)DestroyIcon(large[0]);if(small[0]!=IntPtr.Zero)DestroyIcon(small[0]);}
      }
      Console.WriteLine(json.Serialize(result));
    }catch{Console.WriteLine("\"\"");}
  }
  public class Input {public string path{get;set;}public int index{get;set;}}
}
