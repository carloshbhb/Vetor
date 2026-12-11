# Generates the pt-BR narration for "Fuga e Resgate" with the offline
# Microsoft Maria Desktop voice, then processes each line with ffmpeg.
# Requires Windows PowerShell (System.Speech) and a full ffmpeg build.

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$rawDir = Join-Path $root "public\audio\rescue\vo-raw"
$outDir = Join-Path $root "public\audio\rescue\vo"
New-Item -ItemType Directory -Force -Path $rawDir, $outDir | Out-Null

$ffmpeg = "C:\Users\Henrique\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.1-full_build\bin\ffmpeg.exe"
if (-not (Test-Path $ffmpeg)) {
  $ffmpeg = (Get-Command ffmpeg -ErrorAction SilentlyContinue).Source
}
if (-not $ffmpeg) {
  throw "ffmpeg not found."
}

$lines = @(
  @{ Id = "vo-01"; Text = "A cidade nunca dorme." },
  @{ Id = "vo-02"; Text = "E nunca esquece." },
  @{ Id = "vo-03"; Text = "Eu só queria um lugar para respirar." },
  @{ Id = "vo-04"; Text = "Foi quando eu ouvi." },
  @{ Id = "vo-05"; Text = "Alguém estava preso. Como eu." },
  @{ Id = "vo-06"; Text = "Toda escolha tem um preço." },
  @{ Id = "vo-07"; Text = "A minha era fazer barulho." },
  @{ Id = "vo-08"; Text = "Correr sozinho, eu já sabia." },
  @{ Id = "vo-09"; Text = "Correr com alguém... isso era novo." },
  @{ Id = "vo-10"; Text = "E, pela primeira vez, a cidade pareceu pequena." }
)

Add-Type -AssemblyName System.Speech

foreach ($line in $lines) {
  $rawPath = Join-Path $rawDir "$($line.Id).wav"
  $outPath = Join-Path $outDir "$($line.Id).wav"

  $synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
  try {
    $synth.SelectVoice("Microsoft Maria Desktop")
  } catch {
    Write-Warning "Microsoft Maria Desktop not found; using the default voice."
  }
  $synth.Rate = -1
  $synth.Volume = 100
  $synth.SetOutputToWaveFile($rawPath)
  $synth.Speak($line.Text)
  $synth.SetOutputToNull()
  $synth.Dispose()

  # Subtle pitch-down + EQ/compression/room so the SAPI voice sits better
  # under the score without sounding like a screen reader.
  $filter = "asetrate=48000*0.97,aresample=48000,atempo=1.0309278," +
    "highpass=f=85,lowpass=f=12000," +
    "equalizer=f=220:t=q:w=1.1:g=-2.5," +
    "equalizer=f=2800:t=q:w=1.2:g=2.5," +
    "acompressor=threshold=0.1:ratio=3.5:attack=6:release=160:makeup=3," +
    "aecho=0.7:0.6:32:0.16,apad=pad_dur=0.25," +
    "loudnorm=I=-17:TP=-2:LRA=6"

  & $ffmpeg -hide_banner -loglevel error -y -i $rawPath -af $filter -ar 48000 -ac 1 $outPath
  if ($LASTEXITCODE -ne 0) {
    throw "ffmpeg failed for $($line.Id)"
  }

  $duration = & (Join-Path (Split-Path $ffmpeg) "ffprobe.exe") -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 $outPath
  Write-Output ("{0}  {1,6:N2}s  {2}" -f $line.Id, [double]$duration, $line.Text)
}
