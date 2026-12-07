$ErrorActionPreference='SilentlyContinue'
$o=@{}
$c=Get-CimInstance Win32_Processor | Select-Object -First 1
$o.cpu=@{name=$c.Name;cores=$c.NumberOfCores;threads=$c.NumberOfLogicalProcessors}
$gs=@(Get-CimInstance Win32_VideoController | Where-Object {$_.Name -notmatch 'Microsoft Basic'} | Select-Object Name,AdapterRAM,DriverVersion)
$o.gpus=@()
foreach($g in $gs){$o.gpus+=@{name=$g.Name;mem=$g.AdapterRAM;driver=$g.DriverVersion}}
$os=Get-CimInstance Win32_OperatingSystem
$o.ram=@{total=$os.TotalVisibleMemorySize*1024;free=$os.FreePhysicalMemory*1024}
$e=Get-Counter '\GPU Engine(*)\Utilization Percentage' -ErrorAction SilentlyContinue
$u=[ordered]@{}
foreach($s in $e.CounterSamples){if($s.InstanceName -match 'luid_(0x[0-9A-Fa-f]+_0x[0-9A-Fa-f]+)'){$l=$matches[1];$u[$l]=[double]$u[$l]+[double]$s.CookedValue}}
$o.gpuUse=@()
foreach($k in $u.Keys){$o.gpuUse+=[math]::Min(100,[math]::Round($u[$k],1))}
$o.cpuUse=[math]::Round((Get-Counter '\Processor(_Total)\% Processor Time' -ErrorAction SilentlyContinue).CounterSamples[0].CookedValue,1)
$o|ConvertTo-Json -Compress -Depth 6