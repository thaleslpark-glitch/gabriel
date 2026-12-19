# JUCE: visualizador em Component + Timer com FIFO lock-free

Regra: a thread de áudio só **copia amostras** para uma FIFO sem lock; a UI (thread de mensagens) lê, faz FFT e
desenha num `juce::Timer` (30–60 Hz). Nunca chamar `repaint()`, alocar ou travar mutex no `processBlock`.

## FIFO áudio → UI
```cpp
// PluginProcessor.h
juce::AbstractFifo fifo { 1 << 15 };
juce::AudioBuffer<float> fifoBuf { 2, 1 << 15 };     // L e R

void pushToFifo(const juce::AudioBuffer<float>& b) {  // chamado no fim do processBlock
    const int n = b.getNumSamples();
    int s1, n1, s2, n2;
    fifo.prepareToWrite(n, s1, n1, s2, n2);           // se cheia, escreve menos (descarta: UI atrasada)
    for (int ch = 0; ch < 2; ++ch) {
        const int src = juce::jmin(ch, b.getNumChannels() - 1);
        if (n1 > 0) fifoBuf.copyFrom(ch, s1, b, src, 0, n1);
        if (n2 > 0) fifoBuf.copyFrom(ch, s2, b, src, n1, n2);
    }
    fifo.finishedWrite(n1 + n2);
}
```
Efeito "passa-direto": o `processBlock` não altera o áudio, só chama `pushToFifo(buffer)`.
Alternativa: `juce::dsp::FIFO`/`juce::AudioVisualiserComponent` (pronto, só forma de onda).

## Editor com Timer
```cpp
class Visualizer : public juce::Component, private juce::Timer {
public:
    explicit Visualizer(OrienteEspectroProcessor& p) : proc(p), fft(order),
        window(size, juce::dsp::WindowingFunction<float>::hann) { startTimerHz(60); }
private:
    static constexpr int order = 11, size = 1 << order;          // 2048
    OrienteEspectroProcessor& proc;
    juce::dsp::FFT fft;
    juce::dsp::WindowingFunction<float> window;
    std::array<float, size * 2> fftData {};
    std::array<float, size> ring {}; int ringPos = 0;
    std::vector<float> bands = std::vector<float>(32), peaks = std::vector<float>(32);

    void timerCallback() override {
        int s1, n1, s2, n2; auto& f = proc.fifo;
        const int ready = f.getNumReady();
        f.prepareToRead(ready, s1, n1, s2, n2);
        auto take = [&](int start, int n) {
            for (int i = 0; i < n; ++i) {                       // mono = (L+R)/2 numa janela circular
                ring[(size_t) ringPos] = 0.5f * (proc.fifoBuf.getSample(0, start + i)
                                               + proc.fifoBuf.getSample(1, start + i));
                ringPos = (ringPos + 1) % size;
            }
        };
        take(s1, n1); take(s2, n2); f.finishedRead(n1 + n2);
        for (int i = 0; i < size; ++i) fftData[(size_t) i] = ring[(size_t) ((ringPos + i) % size)];
        window.multiplyWithWindowingTable(fftData.data(), size);
        fft.performFrequencyOnlyForwardTransform(fftData.data());   // magnitudes em fftData[0..size/2]
        computeBands();                                            // log + dB + picos (mesma lógica do JS)
        repaint();
    }
    void computeBands();
    void paint(juce::Graphics& g) override;                         // barras, osciloscópio, etc.
};
```
- Sample rate para mapear bins: guardar `getSampleRate()` num `std::atomic<double>` no processor.
- Magnitude → dB: `juce::Decibels::gainToDecibels(mag / (size * 0.5f))` (normalização aproximada da janela Hann:
  dividir por `size/4` se quiser 0 dBFS para senoide cheia).
- Espectrograma: `juce::Image` (ARGB) do tamanho do componente; a cada timer, `moveImageSection` 1 px e pintar a
  coluna nova com `setPixelAt`; `g.drawImageAt(img, 0, 0)`.
- Lissajous: guardar L e R separados e desenhar `juce::Path` com pontos (L−R, L+R).
- Desempenho: `setOpaque(true)`; para muitos pixels considere `juce::OpenGLContext` anexado ao editor.
- Mesmos modos/skins do HTML portados: Barras, Osciloscópio, Bola, Espectrograma, Lissajous, Radial (spec).
