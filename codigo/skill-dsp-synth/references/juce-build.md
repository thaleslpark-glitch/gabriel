# JUCE: parâmetros, presets, CMake, build e CI

## AudioProcessorValueTreeState (APVTS)
```cpp
// PluginProcessor.h
juce::AudioProcessorValueTreeState apvts { *this, nullptr, "PARAMS", createLayout() };
static juce::AudioProcessorValueTreeState::ParameterLayout createLayout();

// PluginProcessor.cpp
juce::AudioProcessorValueTreeState::ParameterLayout OrienteAudioProcessor::createLayout() {
    using namespace juce;
    AudioProcessorValueTreeState::ParameterLayout l;
    auto cutoffRange = NormalisableRange<float>(20.f, 20000.f, 0.f, 1.f);
    cutoffRange.setSkewForCentre(1000.f);                                    // escala log-ish
    l.add(std::make_unique<AudioParameterFloat>(ParameterID{"flt_cutoff", 1}, "Corte", cutoffRange, 8000.f,
          AudioParameterFloatAttributes().withLabel("Hz")));
    l.add(std::make_unique<AudioParameterFloat>(ParameterID{"flt_res", 1}, "Ressonância",
          NormalisableRange<float>(0.f, 1.f), 0.2f));
    l.add(std::make_unique<AudioParameterChoice>(ParameterID{"flt_type", 1}, "Tipo",
          StringArray{"LP", "BP", "HP"}, 0));
    l.add(std::make_unique<AudioParameterInt>(ParameterID{"osc1_unison", 1}, "Unison 1", 1, 8, 1));
    l.add(std::make_unique<AudioParameterBool>(ParameterID{"dly_pingpong", 1}, "Ping-pong", false));
    return l;
}
```
- IDs estáveis e iguais aos do HTML (ex.: `osc1_wave`, `flt_cutoff`, `dly_time_l`, `dly_pitch_p1`). Nunca renomear
  depois de lançado (quebra projetos salvos); `ParameterID{id, versionHint}` exigido no AU/VST3 moderno.
- Leitura rápida no áudio: guardar `std::atomic<float>* cutoff = apvts.getRawParameterValue("flt_cutoff");` no
  construtor; no `processBlock`, `cutoff->load()` → `SmoothedValue`.
- UI: `SliderAttachment`, `ComboBoxAttachment`, `ButtonAttachment` (`apvts`, id, componente).
- Ranges log para frequência/tempo: `setSkewForCentre` ou `NormalisableRange` com lambdas de/para 0..1.

## Estado e presets
```cpp
void getStateInformation(juce::MemoryBlock& dest) override {
    auto state = apvts.copyState();
    std::unique_ptr<juce::XmlElement> xml(state.createXml());
    copyXmlToBinary(*xml, dest);
}
void setStateInformation(const void* data, int size) override {
    std::unique_ptr<juce::XmlElement> xml(getXmlFromBinary(data, size));
    if (xml && xml->hasTagName(apvts.state.getType()))
        apvts.replaceState(juce::ValueTree::fromXml(*xml));
}
```
- Presets de fábrica: XML/JSON em `BinaryData` (`juce_add_binary_data`), carregados com `replaceState`;
  presets do usuário em `File::getSpecialLocation(userApplicationDataDirectory)/SuaMarca/OrienteSynth/Presets`.
- Mesmo formato JSON `{ "nome": "...", "params": { "flt_cutoff": 8000, ... } }` no HTML e no JUCE → presets portáveis.
- `getProgram/setCurrentProgram` opcional (lista de presets para hosts).

## processBlock — esqueleto
```cpp
void processBlock(juce::AudioBuffer<float>& buf, juce::MidiBuffer& midi) override {
    juce::ScopedNoDenormals noDenormals;
    for (int ch = getTotalNumInputChannels(); ch < getTotalNumOutputChannels(); ++ch)
        buf.clear(ch, 0, buf.getNumSamples());
    readParams();                                  // atomics → alvos dos smoothers
    synth.renderNextBlock(buf, midi, 0, buf.getNumSamples());
    fx.process(buf);                               // distorção → chorus → super delay → reverb
}
```

## CMake (JUCE 8 via FetchContent)
```cmake
cmake_minimum_required(VERSION 3.22)
project(OrienteSynth VERSION 0.1.0)
set(CMAKE_CXX_STANDARD 17)
include(FetchContent)
FetchContent_Declare(JUCE GIT_REPOSITORY https://github.com/juce-framework/JUCE.git
                     GIT_TAG 8.0.4  GIT_SHALLOW TRUE)        # confira a tag mais recente
FetchContent_MakeAvailable(JUCE)

juce_add_plugin(OrienteSynth
    COMPANY_NAME "SuaMarca"
    PLUGIN_MANUFACTURER_CODE Thal          # 4 chars, 1ª maiúscula
    PLUGIN_CODE Orsy                       # 4 chars, único
    IS_SYNTH TRUE  NEEDS_MIDI_INPUT TRUE  NEEDS_MIDI_OUTPUT FALSE
    FORMATS VST3 AU Standalone              # AU só compila no macOS (ignorado nos outros)
    PRODUCT_NAME "Oriente Synth"
    COPY_PLUGIN_AFTER_BUILD FALSE)
target_sources(OrienteSynth PRIVATE src/PluginProcessor.cpp src/PluginEditor.cpp)
target_compile_definitions(OrienteSynth PUBLIC JUCE_WEB_BROWSER=0 JUCE_USE_CURL=0 JUCE_VST3_CAN_REPLACE_VST2=0)
target_link_libraries(OrienteSynth PRIVATE juce::juce_audio_utils juce::juce_dsp
    PUBLIC juce::juce_recommended_config_flags juce::juce_recommended_lto_flags juce::juce_recommended_warning_flags)
```
- Saída: `build/OrienteSynth_artefacts/Release/{VST3,AU,Standalone}/`.
- Efeito (Espectro): `IS_SYNTH FALSE`, `NEEDS_MIDI_INPUT FALSE`.
- Linux: `sudo apt install libasound2-dev libx11-dev libxrandr-dev libxinerama-dev libxcursor-dev
  libfreetype-dev libfontconfig1-dev libgl1-mesa-dev libcurl4-openssl-dev libwebkit2gtk-4.1-dev` (as duas últimas
  só se usar curl/web browser).
- Build: `cmake -B build -DCMAKE_BUILD_TYPE=Release && cmake --build build --config Release -j`.
- macOS universal: `-DCMAKE_OSX_ARCHITECTURES="arm64;x86_64" -DCMAKE_OSX_DEPLOYMENT_TARGET=10.13`.

## GitHub Actions (Windows + macOS + Linux) com pluginval
```yaml
name: build
on: [push, workflow_dispatch]
jobs:
  build:
    strategy:
      fail-fast: false
      matrix:
        include:
          - { os: windows-latest, pv: pluginval_Windows.zip }
          - { os: macos-latest,   pv: pluginval_macOS.zip }
          - { os: ubuntu-22.04,   pv: pluginval_Linux.zip }
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - if: runner.os == 'Linux'
        run: sudo apt-get update && sudo apt-get install -y libasound2-dev libx11-dev libxrandr-dev libxinerama-dev libxcursor-dev libfreetype6-dev libfontconfig1-dev libgl1-mesa-dev
      - name: Configure
        shell: bash
        run: |
          EXTRA=""; [ "$RUNNER_OS" = "macOS" ] && EXTRA='-DCMAKE_OSX_ARCHITECTURES=arm64;x86_64'
          cmake -B build -DCMAKE_BUILD_TYPE=Release $EXTRA
      - run: cmake --build build --config Release -j 4
      - name: pluginval
        shell: bash
        run: |
          curl -L -o pv.zip https://github.com/Tracktion/pluginval/releases/latest/download/${{ matrix.pv }}
          unzip -q pv.zip
          VST3=$(find build -name "*.vst3" -maxdepth 5 -type d | head -1)
          case "$RUNNER_OS" in
            Windows) ./pluginval.exe --strictness-level 5 --validate "$VST3" ;;
            macOS)   ./pluginval.app/Contents/MacOS/pluginval --strictness-level 5 --validate "$VST3" ;;
            Linux)   ./pluginval --strictness-level 5 --validate "$VST3" ;;
          esac
      - uses: actions/upload-artifact@v4
        with:
          name: OrienteSynth-${{ runner.os }}
          path: build/OrienteSynth_artefacts/Release/
```
- pluginval (Tracktion, github.com/Tracktion/pluginval): `--strictness-level 1..10`, 5 = mínimo recomendado para
  compatibilidade com hosts; retorna exit code 0 se passar (CI falha caso contrário). Níveis ≥ 6 incluem fuzzing
  de parâmetros. No Linux sem display, rodar com `xvfb-run` se testar o editor (ou `--skip-gui-tests`).
- AU no macOS: validar com `auval -v aumu Orsy Thal` (precisa copiar para `~/Library/Audio/Plug-Ins/Components`).
- Plugins não assinados no macOS: o usuário precisa liberar no Gatekeeper (`xattr -dr com.apple.quarantine`).
- Também existe a skill `juce-dev:ci`/`/juce-dev:build` — use-a se quiser o template pronto do plugin juce-dev.
