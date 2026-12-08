using System;
using System.Windows.Forms;
class BatteryBridge {
  static void Main(){
    var p=SystemInformation.PowerStatus;
    bool present=(p.BatteryChargeStatus&BatteryChargeStatus.NoSystemBattery)==0;
    bool known=present&&p.BatteryChargeStatus!=BatteryChargeStatus.Unknown&&p.BatteryLifePercent>=0&&p.BatteryLifePercent<=1;
    bool charging=p.PowerLineStatus==PowerLineStatus.Online;
    Console.WriteLine("{\"present\":"+(present?"true":"false")+",\"percent\":"+(known?Math.Round(p.BatteryLifePercent*100).ToString(System.Globalization.CultureInfo.InvariantCulture):"null")+",\"charging\":"+(charging?"true":"false")+"}");
  }
}
