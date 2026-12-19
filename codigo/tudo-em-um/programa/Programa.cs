// Tudo em Um (programa): converte audio e video do PC e mede BPM e tom. Nada sai do computador.
// Compila com o csc.exe que ja vem no Windows (C# 5, .NET Framework 4). Usa o ffmpeg, que o proprio programa busca se faltar.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("Tudo em Um")]
[assembly: AssemblyVersion("1.0.0.0")]

public class Formato
{
    public string Id, Nome, Ext, Args; public bool Audio;
    public Formato(string id, string nome, string ext, bool audio, string args) { Id = id; Nome = nome; Ext = ext; Audio = audio; Args = args; }
    public override string ToString() { return Nome; }
    public static readonly Formato[] Todos = {
        new Formato("mp3", "MP3 320 kbps", ".mp3", true, "-vn -map 0:a:0 -c:a libmp3lame -b:a 320k -id3v2_version 3"),
        new Formato("mp3-192", "MP3 192 kbps", ".mp3", true, "-vn -map 0:a:0 -c:a libmp3lame -b:a 192k -id3v2_version 3"),
        new Formato("wav", "WAV 16 bits", ".wav", true, "-vn -map 0:a:0 -c:a pcm_s16le"),
        new Formato("flac", "FLAC", ".flac", true, "-vn -map 0:a:0 -c:a flac"),
        new Formato("m4a", "M4A (AAC)", ".m4a", true, "-vn -map 0:a:0 -c:a aac -b:a 256k"),
        new Formato("opus", "Opus", ".opus", true, "-vn -map 0:a:0 -c:a libopus -b:a 160k"),
        new Formato("mp4", "Vídeo MP4", ".mp4", false, "-map 0:v:0 -map 0:a:0? -vf \"scale=trunc(iw/2)*2:trunc(ih/2)*2\" -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart"),
        new Formato("mp4-720", "Vídeo MP4 até 720p", ".mp4", false, "-map 0:v:0 -map 0:a:0? -vf \"scale=-2:'trunc(min(720,ih)/2)*2'\" -c:v libx264 -preset medium -crf 22 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart"),
        new Formato("gif", "GIF (primeiros 15 s)", ".gif", false, "-t 15 -vf \"fps=12,scale=480:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse\" -loop 0 -an")
    };
    public static Formato Achar(string id) { foreach (Formato f in Todos) if (f.Id == id) return f; return null; }
}

public class Motor
{
    public const string UrlFfmpeg = "https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip";
    static readonly CultureInfo Inv = CultureInfo.InvariantCulture;
    readonly object trava = new object();
    Process atual; public volatile bool Cancelado;

    public static string PastaDados { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "TudoEmUmPrograma"); } }

    public static string AcharFfmpeg()
    {
        List<string> pastas = new List<string>();
        pastas.Add(AppDomain.CurrentDomain.BaseDirectory);
        pastas.Add(PastaDados);
        pastas.AddRange((Environment.GetEnvironmentVariable("PATH") ?? "").Split(';'));
        foreach (string p in pastas)
        {
            if (p.Trim().Length == 0) continue;
            try { string f = Path.Combine(p.Trim().Trim('"'), "ffmpeg.exe"); if (Path.IsPathRooted(f) && File.Exists(f)) return f; } catch (ArgumentException) { }
        }
        return null;
    }

    public void BaixarFfmpeg(string url, Action<int> progresso)
    {
        Directory.CreateDirectory(PastaDados);
        string zip = Path.Combine(PastaDados, "ffmpeg.zip"), parte = Path.Combine(PastaDados, "ffmpeg.parte");
        try
        {
            ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072; // TLS 1.2
            HttpWebRequest rq = (HttpWebRequest)WebRequest.Create(url); rq.UserAgent = "TudoEmUm/1.0";
            using (WebResponse rs = rq.GetResponse())
            using (Stream de = rs.GetResponseStream())
            using (FileStream para = File.Create(zip))
            {
                byte[] b = new byte[1 << 16]; long feito = 0; int n, ultimo = -1;
                while ((n = de.Read(b, 0, b.Length)) > 0)
                {
                    if (Cancelado) throw new OperationCanceledException();
                    para.Write(b, 0, n); feito += n;
                    int pct = rs.ContentLength > 0 ? (int)(feito * 100 / rs.ContentLength) : 0;
                    if (pct != ultimo) { ultimo = pct; progresso(pct); }
                }
                if (rs.ContentLength > 0 && feito != rs.ContentLength) throw new IOException("O download do ffmpeg parou no meio. Tente de novo.");
            }
            bool achou = false;
            using (ZipArchive z = ZipFile.OpenRead(zip))
                foreach (ZipArchiveEntry e in z.Entries)
                    if (e.Name == "ffmpeg.exe") { e.ExtractToFile(parte, true); achou = true; break; }
            if (!achou) throw new IOException("O pacote baixado não trouxe o ffmpeg.exe.");
            string fim = Path.Combine(PastaDados, "ffmpeg.exe");
            File.Delete(fim); File.Move(parte, fim);
        }
        finally { try { File.Delete(zip); File.Delete(parte); } catch (IOException) { } }
    }

    // Roda o ffmpeg e devolve o codigo de saida; as ultimas linhas de erro ficam em "erro".
    int Rodar(string args, Action<string> linhaSaida, out string erro)
    {
        string exe = AcharFfmpeg();
        if (exe == null) throw new FileNotFoundException("Falta o ffmpeg.");
        ProcessStartInfo si = new ProcessStartInfo(exe, args);
        si.UseShellExecute = false; si.CreateNoWindow = true; si.RedirectStandardOutput = true; si.RedirectStandardError = true;
        si.StandardErrorEncoding = Encoding.UTF8;
        List<string> erros = new List<string>();
        using (Process p = new Process())
        {
            p.StartInfo = si;
            p.ErrorDataReceived += delegate(object s, DataReceivedEventArgs e) { if (!string.IsNullOrEmpty(e.Data)) lock (erros) { erros.Add(e.Data); if (erros.Count > 200) erros.RemoveAt(0); } };
            p.OutputDataReceived += delegate(object s, DataReceivedEventArgs e) { if (e.Data != null && linhaSaida != null) linhaSaida(e.Data); };
            lock (trava) { if (Cancelado) throw new OperationCanceledException(); p.Start(); atual = p; }
            p.BeginErrorReadLine(); p.BeginOutputReadLine(); p.WaitForExit();
            lock (trava) atual = null;
            if (Cancelado) throw new OperationCanceledException();
            lock (erros) erro = string.Join("\n", erros.ToArray());
            return p.ExitCode;
        }
    }

    public void Cancelar()
    {
        lock (trava) { Cancelado = true; try { if (atual != null && !atual.HasExited) atual.Kill(); } catch (InvalidOperationException) { } }
    }

    public double Duracao(string arq)
    {
        string e; Rodar("-hide_banner -nostdin -i \"" + arq + "\"", null, out e);
        Match m = Regex.Match(e, @"Duration: (\d+):(\d+):([\d.]+)");
        return m.Success ? int.Parse(m.Groups[1].Value) * 3600 + int.Parse(m.Groups[2].Value) * 60 + double.Parse(m.Groups[3].Value, Inv) : 0;
    }

    static string Livre(string dir, string nome, string ext)
    {
        string c = Path.Combine(dir, nome + ext);
        for (int i = 2; File.Exists(c); i++) c = Path.Combine(dir, nome + " (" + i + ")" + ext);
        return c;
    }

    // Converte sem tocar no original. Grava num nome provisorio e so troca quando deu certo.
    public string Converter(string arq, Formato f, string pasta, BaResultado medida, Action<int> progresso)
    {
        string dir = string.IsNullOrEmpty(pasta) ? Path.GetDirectoryName(arq) : pasta;
        Directory.CreateDirectory(dir);
        double dur = Duracao(arq); if (f.Id == "gif" && dur > 15) dur = 15;
        string nome = Path.GetFileNameWithoutExtension(arq);
        if (medida != null && !Regex.IsMatch(nome, @" - \d{2,3}(\.\d)?bpm \d{1,2}[AB]$")) nome += " - " + BpmTexto(medida.Bpm) + "bpm " + medida.Camelot;
        string tmp = Path.Combine(dir, "tudoemum-" + Guid.NewGuid().ToString("N") + f.Ext), e;
        try
        {
            int cod = Rodar("-hide_banner -nostdin -y -i \"" + arq + "\" " + f.Args + " -map_metadata 0 -progress pipe:1 -nostats \"" + tmp + "\"", delegate(string l)
            {
                Match m = Regex.Match(l, @"^out_time_us=(\d+)");
                if (m.Success && dur > 0) progresso((int)Math.Min(99, double.Parse(m.Groups[1].Value, Inv) / 10000.0 / dur));
            }, out e);
            if (cod != 0 || !File.Exists(tmp) || new FileInfo(tmp).Length == 0) throw new IOException(Motivo(e, f));
            string fim = Livre(dir, nome, f.Ext); File.Move(tmp, fim); return fim;
        }
        finally { if (File.Exists(tmp)) File.Delete(tmp); }
    }

    static string Motivo(string e, Formato f)
    {
        if (e.Contains("matches no streams")) return f.Audio ? "este arquivo não tem som" : "este arquivo não tem vídeo";
        if (e.Contains("Invalid data found")) return "arquivo com defeito ou que não é de áudio nem vídeo";
        if (e.Contains("No space left")) return "o disco encheu";
        string[] l = e.Split('\n'); return l[l.Length - 1];
    }

    // Mede os primeiros 10 minutos.
    public BaResultado Medir(string arq)
    {
        string tmp = Path.Combine(Path.GetTempPath(), "tudoemum-" + Guid.NewGuid().ToString("N") + ".f32"), e;
        try
        {
            int cod = Rodar("-v error -nostdin -y -i \"" + arq + "\" -vn -map 0:a:0 -ac 1 -ar 11025 -t 600 -f f32le \"" + tmp + "\"", null, out e);
            if (cod != 0 || !File.Exists(tmp)) throw new IOException(Motivo(e, Formato.Todos[0]));
            byte[] b = File.ReadAllBytes(tmp);
            if (b.Length < 11025 * 4 * 10) throw new IOException("precisa de pelo menos 10 segundos de som");
            float[] x = new float[b.Length / 4]; Buffer.BlockCopy(b, 0, x, 0, x.Length * 4);
            double pico = 0; foreach (float v in x) if (Math.Abs(v) > pico) pico = Math.Abs(v);
            if (pico < 0.0005) throw new IOException("o arquivo está em silêncio");
            return BaAnalisador.Analisar(x, 11025);
        }
        finally { if (File.Exists(tmp)) File.Delete(tmp); }
    }

    public static string BpmTexto(double b) { double r = Math.Round(b); return Math.Abs(b - r) < 0.13 ? ((int)r).ToString(Inv) : b.ToString("0.0", Inv); }
}

public class Janela : Form
{
    static readonly Color Fundo = Color.FromArgb(22, 23, 27), Caixa = Color.FromArgb(36, 37, 44), Claro = Color.FromArgb(232, 232, 234), Vermelho = Color.FromArgb(198, 40, 40);
    readonly ListView lista = new ListView(); readonly ComboBox formato = new ComboBox();
    readonly CheckBox comBpm = new CheckBox(); readonly Label aviso = new Label(), pastaTxt = new Label(); readonly ProgressBar barra = new ProgressBar();
    readonly Button btAdd, btLimpar, btMedir, btConv, btPasta, btAbrir, btParar;
    string pasta = "", ultimaPasta = ""; Motor motor; readonly Dictionary<string, BaResultado> medidas = new Dictionary<string, BaResultado>(StringComparer.OrdinalIgnoreCase);

    public Janela()
    {
        Text = "Tudo em Um"; BackColor = Fundo; ForeColor = Claro; Font = new Font("Segoe UI", 9.5f);
        AutoScaleMode = AutoScaleMode.Dpi; ClientSize = new Size(860, 520); MinimumSize = new Size(760, 420); StartPosition = FormStartPosition.CenterScreen;
        try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch (ArgumentException) { }
        btAdd = Botao("Escolher arquivos", false); btLimpar = Botao("Limpar lista", false); btMedir = Botao("Medir BPM e tom", false);
        btConv = Botao("Converter", true); btPasta = Botao("Pasta de saída", false); btAbrir = Botao("Abrir pasta", false); btParar = Botao("Parar", false);
        btParar.Enabled = false; btAbrir.Enabled = false;

        lista.Dock = DockStyle.Fill; lista.View = View.Details; lista.FullRowSelect = true; lista.BackColor = Caixa; lista.ForeColor = Claro; lista.BorderStyle = BorderStyle.None; lista.ShowItemToolTips = true;
        lista.Columns.Add("Arquivo", 400); lista.Columns.Add("BPM", 60); lista.Columns.Add("Tom", 60); lista.Columns.Add("Camelot", 70); lista.Columns.Add("Situação", 240);
        lista.AccessibleName = "Arquivos";
        formato.DropDownStyle = ComboBoxStyle.DropDownList; formato.Width = 170; formato.Margin = new Padding(3, 7, 8, 3); formato.Items.AddRange(Formato.Todos); formato.SelectedIndex = 0; formato.AccessibleName = "Formato";
        comBpm.Text = "Pôr BPM e tom no nome"; comBpm.AutoSize = true; comBpm.Margin = new Padding(6, 9, 8, 3);
        pastaTxt.AutoSize = true; pastaTxt.Margin = new Padding(4, 11, 3, 3); pastaTxt.Text = "na pasta de cada arquivo";
        aviso.Dock = DockStyle.Bottom; aviso.Height = 30; aviso.Padding = new Padding(10, 6, 10, 0); aviso.AutoEllipsis = true; aviso.Text = "Arraste músicas ou vídeos para cá. O original nunca é alterado.";
        barra.Dock = DockStyle.Bottom; barra.Height = 6;

        FlowLayoutPanel cima = Faixa(DockStyle.Top), baixo = Faixa(DockStyle.Bottom);
        cima.Controls.AddRange(new Control[] { btAdd, btLimpar, btMedir, btParar, btAbrir });
        baixo.Controls.AddRange(new Control[] { formato, comBpm, btConv, btPasta, pastaTxt });
        Controls.AddRange(new Control[] { lista, cima, baixo, barra, aviso });

        AllowDrop = true;
        DragEnter += delegate(object s, DragEventArgs e) { if (motor == null && e.Data.GetDataPresent(DataFormats.FileDrop)) e.Effect = DragDropEffects.Copy; };
        DragDrop += delegate(object s, DragEventArgs e) { Adicionar((string[])e.Data.GetData(DataFormats.FileDrop)); };
        btAdd.Click += delegate
        {
            using (OpenFileDialog d = new OpenFileDialog())
            {
                d.Multiselect = true; d.Filter = "Áudio e vídeo|*.mp3;*.wav;*.flac;*.m4a;*.aac;*.ogg;*.opus;*.wma;*.aif;*.aiff;*.mp4;*.mkv;*.webm;*.mov;*.avi;*.wmv;*.m4v|Todos|*.*";
                if (d.ShowDialog(this) == DialogResult.OK) Adicionar(d.FileNames);
            }
        };
        btLimpar.Click += delegate { lista.Items.Clear(); };
        btPasta.Click += delegate
        {
            using (FolderBrowserDialog d = new FolderBrowserDialog()) if (d.ShowDialog(this) == DialogResult.OK) { pasta = d.SelectedPath; pastaTxt.Text = pasta; }
        };
        btAbrir.Click += delegate { if (Directory.Exists(ultimaPasta)) Process.Start("explorer.exe", "\"" + ultimaPasta + "\""); };
        btMedir.Click += delegate { Trabalhar(false); };
        btConv.Click += delegate { Trabalhar(true); };
        btParar.Click += delegate { if (motor != null) { motor.Cancelar(); btParar.Enabled = false; } };
        FormClosing += delegate { if (motor != null) motor.Cancelar(); };
    }

    static FlowLayoutPanel Faixa(DockStyle d) { FlowLayoutPanel f = new FlowLayoutPanel(); f.Dock = d; f.AutoSize = true; f.Padding = new Padding(8); return f; }
    static Button Botao(string t, bool forte)
    {
        Button b = new Button(); b.Text = t; b.AutoSize = true; b.FlatStyle = FlatStyle.Flat; b.Padding = new Padding(8, 3, 8, 3);
        b.BackColor = forte ? Vermelho : Caixa; b.ForeColor = Claro; b.FlatAppearance.BorderColor = Color.FromArgb(80, 82, 92); return b;
    }

    public void Adicionar(string[] arqs)
    {
        foreach (string a in arqs)
        {
            if (!File.Exists(a)) continue;
            bool tem = false; foreach (ListViewItem i in lista.Items) if (string.Equals((string)i.Tag, a, StringComparison.OrdinalIgnoreCase)) tem = true;
            if (tem) continue;
            ListViewItem it = new ListViewItem(new string[] { Path.GetFileName(a), "", "", "", "" }); it.Tag = a; it.ToolTipText = a; lista.Items.Add(it);
        }
        aviso.Text = lista.Items.Count + " arquivo(s) na lista.";
    }

    void Na(Action a) { try { if (!IsDisposed && IsHandleCreated) BeginInvoke(a); } catch (InvalidOperationException) { } }
    void Ocupar(bool sim)
    {
        foreach (Control c in new Control[] { btAdd, btLimpar, btMedir, btConv, btPasta, formato, comBpm }) c.Enabled = !sim;
        btParar.Enabled = sim; btAbrir.Enabled = !sim && ultimaPasta != ""; if (!sim) barra.Value = 0;
    }

    void Trabalhar(bool converter)
    {
        if (lista.Items.Count == 0) { aviso.Text = "Escolha ou arraste pelo menos um arquivo."; return; }
        bool falta = Motor.AcharFfmpeg() == null;
        if (falta && MessageBox.Show(this, "Falta o ffmpeg, o conversor gratuito que este programa usa.\n\nBaixar agora do GitHub? São cerca de 210 MB, só na primeira vez.", "Tudo em Um", MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return;
        List<ListViewItem> itens = new List<ListViewItem>(); List<string> arqs = new List<string>();
        foreach (ListViewItem i in lista.Items) { itens.Add(i); arqs.Add((string)i.Tag); i.SubItems[4].Text = "na fila"; }
        Formato f = (Formato)formato.SelectedItem; bool bpm = comBpm.Checked && f.Audio; string saida = pasta;
        Motor m = motor = new Motor(); Ocupar(true);
        Thread t = new Thread(delegate()
        {
            int ok = 0; string fim = null;
            try
            {
                if (falta) m.BaixarFfmpeg(Motor.UrlFfmpeg, delegate(int p) { Na(delegate { barra.Value = p; aviso.Text = "Baixando o ffmpeg: " + p + "%"; }); });
                for (int n = 0; n < itens.Count; n++)
                {
                    ListViewItem it = itens[n]; string arq = arqs[n]; int num = n + 1;
                    Na(delegate { it.SubItems[4].Text = converter ? "convertendo" : "medindo"; it.EnsureVisible(); aviso.Text = num + " de " + itens.Count; });
                    try
                    {
                        BaResultado r = null;
                        if (!converter || bpm)
                        {
                            lock (medidas) medidas.TryGetValue(arq, out r);
                            if (r == null) { r = m.Medir(arq); lock (medidas) medidas[arq] = r; }
                            BaResultado v = r; Na(delegate { it.SubItems[1].Text = Motor.BpmTexto(v.Bpm); it.SubItems[2].Text = v.Tom; it.SubItems[3].Text = v.Camelot; });
                        }
                        string sit = "medido";
                        if (converter)
                        {
                            string novo = m.Converter(arq, f, saida, r, delegate(int p) { Na(delegate { barra.Value = p; }); });
                            sit = Path.GetFileName(novo); string d = Path.GetDirectoryName(novo); Na(delegate { ultimaPasta = d; });
                        }
                        ok++; Na(delegate { it.SubItems[4].Text = sit; });
                    }
                    catch (OperationCanceledException) { throw; }
                    catch (Exception e) { string msg = e.Message; Na(delegate { it.SubItems[4].Text = "não deu: " + msg; }); }
                }
                fim = ok == itens.Count ? "Pronto: " + ok + " arquivo(s)." : ok + " de " + itens.Count + " deram certo. Veja o motivo na coluna Situação.";
            }
            catch (OperationCanceledException) { fim = "Parado."; Na(delegate { foreach (ListViewItem i in itens) { string s = i.SubItems[4].Text; if (s == "na fila" || s == "medindo" || s == "convertendo") i.SubItems[4].Text = "parado"; } }); }
            catch (Exception e) { fim = "Não deu: " + e.Message; }
            Na(delegate { motor = null; Ocupar(false); aviso.Text = fim; });
        });
        t.IsBackground = true; t.Start();
    }
}

public static class Programa
{
    // Uso em testes: --medir <arquivo> <saida.txt> | --converter <arquivo> <formato> <pasta> <saida.txt> | --baixar <url> <saida.txt> | --foto <saida.png> [arquivos]
    [STAThread]
    public static int Main(string[] a)
    {
        if (a.Length == 3 && a[0] == "--medir") return Linha(a[2], delegate { return BaAnalisador.ParaJson(new Motor().Medir(a[1])); });
        if (a.Length == 5 && a[0] == "--converter") return Linha(a[4], delegate { return new Motor().Converter(a[1], Formato.Achar(a[2]), a[3], null, delegate { }); });
        if (a.Length == 3 && a[0] == "--baixar") return Linha(a[2], delegate { new Motor().BaixarFfmpeg(a[1], delegate { }); return Motor.AcharFfmpeg(); });
        Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
        Janela j = new Janela();
        if (a.Length >= 2 && a[0] == "--foto")
        {
            List<string> arqs = new List<string>(a); arqs.RemoveRange(0, 2);
            j.StartPosition = FormStartPosition.Manual; j.Location = new Point(-4000, -4000); j.ShowInTaskbar = false; j.Show(); j.Adicionar(arqs.ToArray()); Application.DoEvents();
            using (Bitmap b = new Bitmap(j.Width, j.Height)) { j.DrawToBitmap(b, new Rectangle(0, 0, b.Width, b.Height)); b.Save(a[1]); }
            return 0;
        }
        Application.Run(j); return 0;
    }
    static int Linha(string saida, Func<string> f)
    {
        try { File.WriteAllText(saida, f(), Encoding.UTF8); return 0; }
        catch (Exception e) { File.WriteAllText(saida, "ERRO " + e.Message, Encoding.UTF8); return 1; }
    }
}
