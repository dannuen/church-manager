# throwaway: drive the native open dialog titled "Chọn ảnh" with UI Automation. usage: dlg.ps1 dump|type|cancel|shot|wait [arg]
param([string]$Action,[string]$Arg='')
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,System.Windows.Forms,System.Drawing
$ErrorActionPreference='Stop'
function Find-Dlg($timeoutSec=15){
  $title=[string]([char]0x0043+[char]0x0068+[char]0x1ECD+[char]0x006E+' '+[char]0x1EA3+[char]0x006E+[char]0x0068)  # Chọn ảnh
  $cond=New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty,$title)
  $end=(Get-Date).AddSeconds($timeoutSec)
  do{ $e=[System.Windows.Automation.AutomationElement]::RootElement.FindFirst('Children',$cond); if($e){return $e}; Start-Sleep -Milliseconds 300 }while((Get-Date) -lt $end)
  return $null
}
$d=Find-Dlg
if(-not $d){ Write-Output 'NO_DIALOG'; exit 3 }
switch($Action){
 'wait' { Write-Output 'DIALOG_OPEN' }
 'dump' {
   Write-Output ('TITLE: '+$d.Current.Name+' class='+$d.Current.ClassName)
   $all=$d.FindAll('Descendants',[System.Windows.Automation.Condition]::TrueCondition)
   foreach($e in $all){
     $t=$e.Current.ControlType.ProgrammaticName -replace 'ControlType\.',''
     if($t -in 'ComboBox','Edit','Button','ListItem','DataItem','TreeItem','Text','Pane' -and ($e.Current.Name -or $t -in 'ComboBox','Edit')){
       $v=''
       try{ $p=$e.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern); $v=$p.Current.Value }catch{}
       Write-Output ("{0} | name='{1}' | id='{2}' | value='{3}'" -f $t,$e.Current.Name,$e.Current.AutomationId,$v)
     }
   }
 }
 'shot' {
   $r=$d.Current.BoundingRectangle
   $bmp=New-Object System.Drawing.Bitmap([int]$r.Width,[int]$r.Height)
   $g=[System.Drawing.Graphics]::FromImage($bmp); $g.CopyFromScreen([int]$r.X,[int]$r.Y,0,0,$bmp.Size)
   $bmp.Save($Arg,[System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $bmp.Dispose(); Write-Output "saved $Arg"
 }
 'type' {
   # set the File name box (Edit with id 1148) then press Open
   $edit=$d.FindFirst('Descendants',(New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::AutomationIdProperty,'1148')))
   if(-not $edit){ $edit=$d.FindFirst('Descendants',(New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty,[System.Windows.Automation.ControlType]::Edit))) }
   $edit.SetFocus(); Start-Sleep -Milliseconds 200
   $edit.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern).SetValue($Arg)
   Start-Sleep -Milliseconds 300
   [System.Windows.Forms.SendKeys]::SendWait('{ENTER}'); Write-Output "typed+Enter: $Arg"
 }
 'cancel' {
   $b=$d.FindFirst('Descendants',(New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::AutomationIdProperty,'2')))
   $b.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke(); Write-Output 'cancel pressed'
 }
}
