# llama.cpp Setup for Windows

This workspace has been configured with the official, optimized, precompiled binaries for **llama.cpp** (build `b9763`).

## Installed Components

- **CPU Binaries Folder**: `[llama-bin-cpu](file:///C:/Users/sachi/Desktop/lamma-cpp/llama-bin-cpu)`
  - Optimized for your **AMD Ryzen 9 9950X3D** processor (supporting AVX, AVX2, and AVX-512).
- **Vulkan Binaries Folder**: `[llama-bin-vulkan](file:///C:/Users/sachi/Desktop/lamma-cpp/llama-bin-vulkan)`
  - Configured with GPU acceleration using Vulkan (runs on AMD Radeon integrated graphics).
- **Model Folder**: `[models](file:///C:/Users/sachi/Desktop/lamma-cpp/models)`
  - Preloaded with: `qwen2.5-0.5b-instruct-q4_k_m.gguf` (approx. 398MB).

---

## 🚀 How to Run

Open your terminal (PowerShell) in this directory and use the commands below.

### 1. Interactive Chat (CPU Mode)
Run the model directly on your CPU. This is the **fastest option** on your system:
```powershell
.\llama-bin-cpu\llama-cli.exe -m .\models\qwen2.5-0.5b-instruct-q4_k_m.gguf -p "Tell me a short joke." -n 128
```
*To exit interactive mode, type `/exit` or press `Ctrl + C`.*

### 2. Interactive Chat (Vulkan/GPU Mode)
Offload the model to your integrated AMD Radeon Graphics using Vulkan:
```powershell
.\llama-bin-vulkan\llama-cli.exe -m .\models\qwen2.5-0.5b-instruct-q4_k_m.gguf -p "Tell me a short joke." -n 128 -ngl 99
```

### 3. Start a Local API Server (OpenAI Compatible)
Start an API server locally on port `8080` (CPU mode):
```powershell
.\llama-bin-cpu\llama-server.exe -m .\models\qwen2.5-0.5b-instruct-q4_k_m.gguf --port 8080
```
Once running, you can access the web UI at [http://localhost:8080](http://localhost:8080) and make API calls matching the OpenAI format to `http://localhost:8080/v1`.

---

## ⚡ Performance Summary
Based on the tests run during setup:
- **CPU (AMD Ryzen 9 9950X3D)**:
  - **Prompt Eval Speed**: `~1142 tokens/sec`
  - **Generation Speed**: `~114 tokens/sec`
- **Vulkan (AMD Radeon Integrated Graphics)**:
  - **Prompt Eval Speed**: `~46 tokens/sec`
  - **Generation Speed**: `~35 tokens/sec`

> [!NOTE]
> Since your **AMD Ryzen 9 9950X3D** is a top-tier desktop CPU with Zen 5 architecture and AVX-512 instruction support, **CPU-based execution is significantly faster (3.2x faster generation, 24x faster prompt evaluation)** than using the integrated Radeon GPU via Vulkan. We recommend using `llama-bin-cpu` for standard use.

---

## 📥 Adding New Models
You can download any GGUF format model from Hugging Face and place it in the `models/` directory.
For example, to download larger, high-quality models:
- **Llama 3.2 3B Instruct**: `https://huggingface.co/lmstudio-community/Llama-3.2-3B-Instruct-GGUF`
- **Qwen 2.5 7B Instruct**: `https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF`
