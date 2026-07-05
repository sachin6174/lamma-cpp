$ErrorActionPreference = "Stop"

$tag = "b9763"
$cpuZipUrl = "https://github.com/ggml-org/llama.cpp/releases/download/$tag/llama-$tag-bin-win-cpu-x64.zip"
$vulkanZipUrl = "https://github.com/ggml-org/llama.cpp/releases/download/$tag/llama-$tag-bin-win-vulkan-x64.zip"
$modelUrl = "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf"

$currentDir = Get-Location

# Output directories
$cpuDir = Join-Path $currentDir "llama-bin-cpu"
$vulkanDir = Join-Path $currentDir "llama-bin-vulkan"
$modelsDir = Join-Path $currentDir "models"

Write-Host "Cleaning up if directories already exist..." -ForegroundColor Yellow
if (Test-Path $cpuDir) { Remove-Item -Recurse -Force $cpuDir }
if (Test-Path $vulkanDir) { Remove-Item -Recurse -Force $vulkanDir }

New-Item -ItemType Directory -Force -Path $cpuDir | Out-Null
New-Item -ItemType Directory -Force -Path $vulkanDir | Out-Null
New-Item -ItemType Directory -Force -Path $modelsDir | Out-Null

$cpuZipFile = Join-Path $currentDir "llama-cpu-temp.zip"
$vulkanZipFile = Join-Path $currentDir "llama-vulkan-temp.zip"

if (Test-Path $cpuZipFile) { Remove-Item -Force $cpuZipFile }
if (Test-Path $vulkanZipFile) { Remove-Item -Force $vulkanZipFile }

Write-Host "Downloading llama.cpp CPU binaries..." -ForegroundColor Cyan
Invoke-WebRequest -Uri $cpuZipUrl -OutFile $cpuZipFile

Write-Host "Downloading llama.cpp Vulkan binaries..." -ForegroundColor Cyan
Invoke-WebRequest -Uri $vulkanZipUrl -OutFile $vulkanZipFile

# Extract using tar.exe (much more reliable on Windows than Expand-Archive)
Write-Host "Extracting CPU binaries using tar..." -ForegroundColor Yellow
tar.exe -xf $cpuZipFile -C $cpuDir

Write-Host "Extracting Vulkan binaries using tar..." -ForegroundColor Yellow
tar.exe -xf $vulkanZipFile -C $vulkanDir

# Clean up zip files
if (Test-Path $cpuZipFile) { Remove-Item $cpuZipFile -Force }
if (Test-Path $vulkanZipFile) { Remove-Item $vulkanZipFile -Force }

Write-Host "Downloading Qwen2.5 0.5B GGUF Model (approx. 398MB)..." -ForegroundColor Cyan
$modelFile = Join-Path $modelsDir "qwen2.5-0.5b-instruct-q4_k_m.gguf"
if (-not (Test-Path $modelFile)) {
    Invoke-WebRequest -Uri $modelUrl -OutFile $modelFile
} else {
    Write-Host "Model already exists. Skipping download." -ForegroundColor Green
}

Write-Host "Setup complete!" -ForegroundColor Green
Write-Host "Compiled files are in '$cpuDir' and '$vulkanDir' directories."
Write-Host "Model is in '$modelsDir' folder."

# Test CPU
Write-Host "`nTesting llama-cli (CPU)..." -ForegroundColor Cyan
$cliCpuPath = Join-Path $cpuDir "llama-cli.exe"
if (Test-Path $cliCpuPath) {
    & $cliCpuPath -m $modelFile -p "Tell me a short joke." -n 64
} else {
    Write-Error "llama-cli.exe not found in $cpuDir"
}

# Test Vulkan
Write-Host "`nTesting llama-cli (Vulkan)..." -ForegroundColor Cyan
$cliVulkanPath = Join-Path $vulkanDir "llama-cli.exe"
if (Test-Path $cliVulkanPath) {
    & $cliVulkanPath -m $modelFile -p "Tell me a short joke." -n 64 -ngl 99
} else {
    Write-Error "llama-cli.exe not found in $vulkanDir"
}
