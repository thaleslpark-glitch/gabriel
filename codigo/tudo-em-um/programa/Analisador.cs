// Analisador de BPM e tom (Camelot) do ajudante "Tudo em Um".
// Compilado pelo PowerShell com Add-Type (C# 5, .NET Framework), sem dependencias.
// Entrada: audio mono float32, 11025 Hz (o ffmpeg converte). Saida: BPM, tom e codigo Camelot.
using System;
using System.Globalization;

public class BaResultado
{
    public double Bpm;
    public string Tom;          // ex.: "Am", "F#"
    public string Camelot;      // ex.: "8A"
    public double ConfiancaTom; // 0..1
}

public static class BaAnalisador
{
    static readonly string[] Notas = { "C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B" };
    // Camelot por tom (indice = classe de altura, C = 0)
    static readonly string[] CamelotMaior = { "8B", "3B", "10B", "5B", "12B", "7B", "2B", "9B", "4B", "11B", "6B", "1B" };
    static readonly string[] CamelotMenor = { "5A", "12A", "7A", "2A", "9A", "4A", "11A", "6A", "1A", "8A", "3A", "10A" };
    // Perfil "bgate" (o mesmo do bpm_key.py e do Essentia)
    static readonly double[] PerfilMaior = { 1.00, 0.00, 0.42, 0.00, 0.53, 0.37, 0.00, 0.77, 0.00, 0.38, 0.21, 0.30 };
    static readonly double[] PerfilMenor = { 1.00, 0.00, 0.36, 0.39, 0.00, 0.38, 0.00, 0.74, 0.27, 0.00, 0.42, 0.23 };

    public static string AnalisarArquivoF32(string caminho, int sr)
    {
        byte[] b = System.IO.File.ReadAllBytes(caminho);
        int n = b.Length / 4;
        float[] x = new float[n];
        Buffer.BlockCopy(b, 0, x, 0, n * 4);
        return ParaJson(Analisar(x, sr));
    }

    public static BaResultado Analisar(float[] x, int sr)
    {
        BaResultado r = new BaResultado();
        r.Bpm = DetectarBpm(x, sr);
        int tom; bool menor; double conf;
        DetectarTom(x, sr, out tom, out menor, out conf);
        r.Tom = Notas[tom] + (menor ? "m" : "");
        r.Camelot = menor ? CamelotMenor[tom] : CamelotMaior[tom];
        r.ConfiancaTom = conf;
        return r;
    }

    public static string ParaJson(BaResultado r)
    {
        CultureInfo ci = CultureInfo.InvariantCulture;
        return "{\"bpm\":" + r.Bpm.ToString("0.0", ci) + ",\"key\":\"" + r.Tom + "\",\"camelot\":\"" + r.Camelot +
               "\",\"keyConfidence\":" + r.ConfiancaTom.ToString("0.00", ci) + "}";
    }

    // ---------------- FFT (radix 2, no lugar) ----------------
    static void Fft(double[] re, double[] im)
    {
        int n = re.Length;
        for (int i = 1, j = 0; i < n; i++)
        {
            int bit = n >> 1;
            for (; (j & bit) != 0; bit >>= 1) j ^= bit;
            j ^= bit;
            if (i < j) { double t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
        }
        for (int len = 2; len <= n; len <<= 1)
        {
            double ang = -2 * Math.PI / len;
            double wr = Math.Cos(ang), wi = Math.Sin(ang);
            int meio = len / 2;
            for (int i = 0; i < n; i += len)
            {
                double cr = 1, ci = 0;
                for (int k = 0; k < meio; k++)
                {
                    int a = i + k, b = a + meio;
                    double xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
                    re[b] = re[a] - xr; im[b] = im[a] - xi;
                    re[a] += xr; im[a] += xi;
                    double t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
                }
            }
        }
    }

    static double[] Hann(int n)
    {
        double[] w = new double[n];
        for (int i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.Cos(2 * Math.PI * i / n);
        return w;
    }

    // ---------------- BPM ----------------
    static double DetectarBpm(float[] x, int sr)
    {
        const int N = 1024, H = 128;
        double fps = (double)sr / H;
        int quadros = (x.Length - N) / H;
        if (quadros < (int)(fps * 8)) return 0; // menos de 8 s: nao da para medir
        double[] w = Hann(N);
        double[] re = new double[N], im = new double[N];
        int bins = N / 2;
        double[] ant = new double[bins];
        double[] onset = new double[quadros];
        for (int q = 0; q < quadros; q++)
        {
            int o = q * H;
            for (int i = 0; i < N; i++) { re[i] = x[o + i] * w[i]; im[i] = 0; }
            Fft(re, im);
            double fluxo = 0;
            for (int k = 1; k < bins; k++)
            {
                double m = Math.Log(1 + 100 * Math.Sqrt(re[k] * re[k] + im[k] * im[k]));
                double d = m - ant[k];
                if (d > 0) fluxo += d;
                ant[k] = m;
            }
            onset[q] = fluxo;
        }
        // tira a media local (~0,5 s) e fica so com a parte positiva
        int meia = (int)(fps * 0.25);
        double[] acum = new double[quadros + 1];
        for (int q = 0; q < quadros; q++) acum[q + 1] = acum[q] + onset[q];
        double[] env = new double[quadros];
        for (int q = 0; q < quadros; q++)
        {
            int a = Math.Max(0, q - meia), b = Math.Min(quadros, q + meia + 1);
            double v = onset[q] - (acum[b] - acum[a]) / (b - a);
            env[q] = v > 0 ? v : 0;
        }
        // autocorrelacao para atrasos de 220 BPM ate 8 batidas de 70 BPM
        int lagMin = (int)(60 * fps / 220.0), lagMax = (int)(60 * fps / 70.0 * 8) + 2;
        if (lagMax >= quadros) lagMax = quadros - 1;
        double[] ac = new double[lagMax + 1];
        for (int lag = lagMin; lag <= lagMax; lag++)
        {
            double s = 0;
            for (int q = 0; q + lag < quadros; q++) s += env[q] * env[q + lag];
            ac[lag] = s / (quadros - lag);
        }
        // pente: periodo, 2x, 3x e 4x somados; prior suave em volta de 128 BPM
        double melhor = 0, melhorScore = double.MinValue;
        for (double bpm = 70; bpm <= 185; bpm += 0.05)
        {
            double p = 60 * fps / bpm;
            double s = Interp(ac, p) + 0.5 * Interp(ac, 2 * p) + 0.25 * Interp(ac, 3 * p) + 0.5 * Interp(ac, 4 * p);
            double oit = Math.Log(bpm / 128.0, 2);
            s *= Math.Exp(-0.5 * (oit / 0.9) * (oit / 0.9));
            if (s > melhorScore) { melhorScore = s; melhor = bpm; }
        }
        // refina com os multiplos longos (4 e 8 batidas), mais precisos
        double fino = melhor, finoScore = double.MinValue;
        for (double bpm = melhor - 1.5; bpm <= melhor + 1.5; bpm += 0.01)
        {
            double p = 60 * fps / bpm;
            double s = Interp(ac, p) + Interp(ac, 2 * p) + Interp(ac, 4 * p) + Interp(ac, 8 * p);
            if (s > finoScore) { finoScore = s; fino = bpm; }
        }
        double redondo = Math.Round(fino);
        if (Math.Abs(fino - redondo) < 0.13) return redondo; // mesmo criterio do bpm_key.py
        return Math.Round(fino * 10) / 10.0;
    }

    static double Interp(double[] a, double pos)
    {
        int i = (int)Math.Floor(pos);
        if (i < 0 || i + 1 >= a.Length) return 0;
        double f = pos - i;
        return a[i] * (1 - f) + a[i + 1] * f;
    }

    // ---------------- Tom ----------------
    // Versao enxuta do HPCP do Essentia (o mesmo metodo do bpm_key.py): picos espectrais com
    // interpolacao parabolica, contribuicao dos sub-harmonicos e perfil "bgate" (feito com faixas do Beatport).
    static readonly double[][] Harm = MontarHarmonicos();
    static double[][] MontarHarmonicos()
    {
        // harmonicos 1..5: deslocamento em semitons (mod 12) e peso
        System.Collections.Generic.List<double[]> t = new System.Collections.Generic.List<double[]>();
        for (int i = 0; i <= 4; i++)
        {
            double st = 12.0 * Math.Log(i + 1.0, 2), ow = Math.Max(1.0, (st / 12.0) * 0.5);
            while (st >= 12.0 - 1e-5) st -= 12.0;
            bool achou = false;
            foreach (double[] h in t) if (Math.Abs(h[0] - st) < 1e-5) { h[1] += 1.0 / ow; achou = true; break; }
            if (!achou) t.Add(new double[] { st, 1.0 / ow });
        }
        return t.ToArray();
    }

    static void DetectarTom(float[] x, int sr, out int tom, out bool menor, out double conf)
    {
        const int N = 4096, H = 2048;
        int quadros = (x.Length - N) / H;
        double[] croma = new double[12]; // indice 0 = C
        tom = 0; menor = true; conf = 0;
        if (quadros < 1) return;
        double[] w = Hann(N);
        double[] re = new double[N], im = new double[N], mag = new double[N / 2 + 1];
        double esc = (double)sr / N;
        int kMin = Math.Max(2, (int)Math.Ceiling(25.0 / esc)), kMax = Math.Min(N / 2 - 2, (int)(3500.0 / esc));
        // pontos do envelope espectral (a cada 100 Hz), usado para "branquear" os picos
        int nPts = 43;
        int[] eIni = new int[nPts], eFim = new int[nPts];
        double[][] eW = new double[nPts][];
        for (int p = 0; p < nPts; p++)
        {
            double f = p * 100.0;
            int bI = (int)((f - Math.Max(50.0, f * 0.34)) / esc + 0.5), eI = (int)((f + Math.Max(50.0, f * 0.58)) / esc + 0.5);
            bI = Math.Min(N / 2, Math.Max(bI, 0)); eI = Math.Min(N / 2 + 1, Math.Max(eI, bI + 1));
            double c = bI / 2.0 + eI / 2.0;
            eIni[p] = bI; eFim[p] = eI; eW[p] = new double[eI - bI];
            for (int k = bI; k < eI; k++) { double t = 1.0 - Math.Abs(k - c) / (eI - c); eW[p][k - bI] = t * t * t * t; }
        }
        double[] envDb = new double[nPts];
        System.Collections.Generic.List<double[]> picos = new System.Collections.Generic.List<double[]>();
        for (int q = 0; q < quadros; q++)
        {
            int o = q * H;
            double energia = 0;
            for (int i = 0; i < N; i++) { re[i] = x[o + i] * w[i]; im[i] = 0; energia += x[o + i] * x[o + i]; }
            if (energia < 1e-7 * N) continue; // silencio
            Fft(re, im);
            for (int k = 0; k <= N / 2; k++) mag[k] = Math.Sqrt(re[k] * re[k] + im[k] * im[k]) * 4.0 / N;
            for (int p = 0; p < nPts; p++)
            {
                double num = 0, dn = 0;
                for (int k = eIni[p]; k < eFim[p]; k++) { double E = mag[k] * mag[k]; num += E * E * eW[p][k - eIni[p]]; dn += E * eW[p][k - eIni[p]]; }
                double rt = dn > 0 ? Math.Sqrt(num / dn) : 0;
                envDb[p] = rt < 1e-10 ? -200 : 20 * Math.Log10(rt);
            }
            picos.Clear();
            for (int k = kMin; k <= kMax; k++)
            {
                double M = mag[k], L = mag[k - 1], R = mag[k + 1];
                if (!(M > L && M > R && M > 1e-4)) continue;
                double den = L - 2 * M + R;
                double dx = den != 0 ? 0.5 * (L - R) / den : 0;
                picos.Add(new double[] { (k + dx) * esc, M - 0.25 * (L - R) * dx });
            }
            picos.Sort(delegate (double[] u, double[] v) { return v[1].CompareTo(u[1]); });
            int usar = Math.Min(60, picos.Count);
            for (int j = 0; j < usar; j++)
            {
                double f = picos[j][0], val = picos[j][1];
                int ix = Math.Max(0, Math.Min(nPts - 2, (int)Math.Floor(f / 100.0)));
                double env = (f - ix * 100.0) * ((envDb[ix + 1] - envDb[ix]) / 100.0) + envDb[ix];
                double amp = 20 * Math.Log10(Math.Max(val, 1e-300));
                double wdb = amp > env ? 0.0 : (amp > env - 30.0 ? amp - env : -200.0);
                wdb -= 20.0 * f / 4000.0;
                double m2 = Math.Pow(10, wdb / 10.0);
                foreach (double[] h in Harm)
                {
                    double bin = 12.0 * Math.Log(f * Math.Pow(2, -h[0] / 12.0) / 261.6256, 2); // 0 = C
                    double lo = Math.Ceiling(bin - 0.5), hi = Math.Floor(bin + 0.5);
                    double peso = m2 * h[1] * h[1];
                    croma[(((int)lo % 12) + 12) % 12] += Math.Cos(Math.PI * Math.Abs(bin - lo)) * peso;
                    if (hi != lo) croma[(((int)hi % 12) + 12) % 12] += Math.Cos(Math.PI * Math.Abs(bin - hi)) * peso;
                }
            }
        }
        double cmax = 0;
        for (int i = 0; i < 12; i++) if (croma[i] > cmax) cmax = croma[i];
        if (cmax <= 0) return;
        for (int i = 0; i < 12; i++) { croma[i] /= cmax; if (croma[i] < 0.2) croma[i] = 0; }
        double[] notas = new double[24];
        for (int t = 0; t < 12; t++)
        {
            notas[t] = Correl(croma, PerfilMaior, t);
            notas[12 + t] = Correl(croma, PerfilMenor, t);
        }
        int best = 0;
        for (int i = 1; i < 24; i++) if (notas[i] > notas[best]) best = i;
        double segundo = double.MinValue;
        for (int i = 0; i < 24; i++) if (i != best && notas[i] > segundo) segundo = notas[i];
        tom = best % 12; menor = best >= 12;
        conf = Math.Max(0, Math.Min(1, (notas[best] - segundo) * 5));
    }

    static double Correl(double[] c, double[] perfil, int t)
    {
        double mc = 0, mp = 0;
        for (int i = 0; i < 12; i++) { mc += c[i]; mp += perfil[i]; }
        mc /= 12; mp /= 12;
        double num = 0, dc = 0, dp = 0;
        for (int i = 0; i < 12; i++)
        {
            double a = c[(i + t) % 12] - mc, b = perfil[i] - mp;
            num += a * b; dc += a * a; dp += b * b;
        }
        return num / Math.Sqrt(dc * dp + 1e-12);
    }
}
