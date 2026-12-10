# The installer's pictures, from the app icon (run `npm run icons` first, then this; Windows PowerShell):
#   src-tauri/installer/sidebar.bmp  164 x 314, the welcome and finish pages: the rose and the name on the logo's purple
#   src-tauri/installer/header.bmp   150 x 57, the corner of the other pages: the icon and the name, on white
# The installer wizard wants 24-bit BMPs at these sizes.
Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot -Parent
$out = Join-Path $root 'src-tauri\installer'
New-Item -ItemType Directory -Force $out | Out-Null
$icon = [Drawing.Image]::FromFile((Join-Path $root 'src-tauri\icons\icon.png'))
$purple = [Drawing.Color]::FromArgb(0x6C, 0x47, 0xFF)

function New-Canvas($w, $h, $bg) {
  $b = New-Object Drawing.Bitmap $w, $h, ([Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [Drawing.Graphics]::FromImage($b)
  $g.SmoothingMode = 'AntiAlias'; $g.InterpolationMode = 'HighQualityBicubic'; $g.PixelOffsetMode = 'HighQuality'
  $g.TextRenderingHint = 'AntiAliasGridFit'
  $g.Clear($bg)
  return $b, $g
}
# the rose without the edge of the icon's rounded square: the middle of the icon, all purple around the rose
$crop = New-Object Drawing.Rectangle ([int]($icon.Width * 0.14)), ([int]($icon.Height * 0.14)), ([int]($icon.Width * 0.72)), ([int]($icon.Height * 0.72))
function Write-Centered($g, $text, $font, $brush, $w, $y) {
  $size = $g.MeasureString($text, $font)
  $g.DrawString($text, $font, $brush, [single](($w - $size.Width) / 2), [single]$y)
}

# the side picture: the icon's own purple, so its rounded square melts into the background and only the rose shows
$b, $g = New-Canvas 164 314 $purple
$g.DrawImage($icon, (New-Object Drawing.Rectangle 30, 72, 104, 104), $crop, [Drawing.GraphicsUnit]::Pixel)
$font = New-Object Drawing.Font 'Segoe UI Semibold', 17, ([Drawing.GraphicsUnit]::Pixel)
Write-Centered $g 'Wraither' $font ([Drawing.Brushes]::White) 164 196
$g.Dispose(); $b.Save((Join-Path $out 'sidebar.bmp'), [Drawing.Imaging.ImageFormat]::Bmp); $b.Dispose()

# the header picture: sits at the right of the wizard's white header strip
$b, $g = New-Canvas 150 57 ([Drawing.Color]::White)
# right-aligned, as the wizard puts the picture at the header's right edge
$font = New-Object Drawing.Font 'Segoe UI Semibold', 13, ([Drawing.GraphicsUnit]::Pixel)
$tw = $g.MeasureString('Wraither', $font).Width
$x = 150 - 10 - $tw
$g.DrawString('Wraither', $font, (New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(0x22, 0x22, 0x22))), [single]$x, [single]19)
$g.DrawImage($icon, [int]($x - 38), 12, 33, 33)
$g.Dispose(); $b.Save((Join-Path $out 'header.bmp'), [Drawing.Imaging.ImageFormat]::Bmp); $b.Dispose()

$icon.Dispose()
'sidebar.bmp and header.bmp written to src-tauri\installer'
