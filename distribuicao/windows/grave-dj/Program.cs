using System;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

internal interface IMixer {
    float[] Read();
    void Write(int index, float value);
}
internal sealed class Remote : IMixer, IDisposable {
    [DllImport("kernel32", CharSet=CharSet.Unicode, SetLastError=true)]
    private static extern IntPtr LoadLibraryEx(string name, IntPtr file, uint flags);
    [DllImport("kernel32", ExactSpelling=true)]
    private static extern IntPtr GetProcAddress(IntPtr handle, string name);
    [DllImport("kernel32")] private static extern bool FreeLibrary(IntPtr handle);
    [UnmanagedFunctionPointer(CallingConvention.StdCall)] private delegate int Call();
    [UnmanagedFunctionPointer(CallingConvention.StdCall)] private delegate int TypeCall(out int type);
    [UnmanagedFunctionPointer(CallingConvention.StdCall, CharSet=CharSet.Ansi)] private delegate int GetCall(string key, out float value);
    [UnmanagedFunctionPointer(CallingConvention.StdCall, CharSet=CharSet.Ansi)] private delegate int SetCall(string key, float value);
    private IntPtr handle;
    private Call dirty, logout;
    private GetCall get;
    private SetCall set;
    private bool loggedIn;
    private static readonly string[] Keys = {"Strip[2].Gain", "Strip[2].EQGain1", "Strip[2].EQGain2", "Strip[2].EQGain3"};

    private T Bind<T>(string suffix) where T : class {
        IntPtr pointer = GetProcAddress(handle, "VBVMR_" + suffix);
        if (pointer == IntPtr.Zero) throw new InvalidOperationException("API do VoiceMeeter incompatível.");
        return Marshal.GetDelegateForFunctionPointer(pointer, typeof(T)) as T;
    }
    internal Remote() {
        try {
            if (!Environment.Is64BitProcess) throw new InvalidOperationException("Este painel exige Windows x64.");
            foreach (var root in new[] { Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86) }) {
                if (String.IsNullOrEmpty(root)) continue;
                string dll = Path.Combine(root, @"VB\Voicemeeter\VoicemeeterRemote64.dll");
                if (!File.Exists(dll)) continue;
                handle = LoadLibraryEx(dll, IntPtr.Zero, 0x900);
                if (handle != IntPtr.Zero) break;
            }
            if (handle == IntPtr.Zero) throw new InvalidOperationException("Instale o VoiceMeeter Standard x64 pelo site oficial da VB-Audio.");
            logout = Bind<Call>("Logout");
            dirty = Bind<Call>("IsParametersDirty");
            get = Bind<GetCall>("GetParameterFloat");
            set = Bind<SetCall>("SetParameterFloat");
            var typeCall = Bind<TypeCall>("GetVoicemeeterType");
            int result = Bind<Call>("Login")();
            loggedIn = result >= 0;
            if (result != 0) throw new InvalidOperationException("Abra o VoiceMeeter Standard e tente novamente.");
            int type;
            if (typeCall(out type) != 0 || type != 1) throw new InvalidOperationException("Esta edição suporta apenas o VoiceMeeter Standard, não Banana ou Potato.");
        } catch { Dispose(); throw; }
    }
    public float[] Read() {
        if (dirty() < 0) throw new InvalidOperationException("O VoiceMeeter foi desconectado.");
        var values = new float[Keys.Length];
        for (int i = 0; i < values.Length; ++i) {
            if (get(Keys[i], out values[i]) != 0 || Single.IsNaN(values[i]) || Single.IsInfinity(values[i]))
                throw new InvalidOperationException("Não foi possível ler o equalizador do canal virtual.");
        }
        return values;
    }
    public void Write(int index, float value) {
        if (set(Keys[index], value) != 0) throw new InvalidOperationException("O VoiceMeeter recusou um ajuste de áudio.");
    }
    public void Dispose() {
        if (loggedIn) { logout(); loggedIn = false; }
        if (handle != IntPtr.Zero) { FreeLibrary(handle); handle = IntPtr.Zero; }
    }
}

internal sealed class Preset {
    private float[] previous, applied;
    private static bool Near(float a, float b) { return Math.Abs(a-b) < 0.08f; }
    private static void Confirm(IMixer mixer, float[] target) {
        for (int attempt=0; attempt<12; attempt++) {
            float[] read = mixer.Read();
            bool match=true;
            for (int i=0; i<target.Length; i++) if (!Near(read[i], target[i])) match=false;
            if (match) return;
            Thread.Sleep(65);
        }
        throw new InvalidOperationException("O mixer não confirmou todos os ajustes.");
    }
    internal bool CanRestore { get { return previous != null; } }
    internal float[] Apply(IMixer mixer, int bass) {
        if (bass<0 || bass>12) throw new ArgumentOutOfRangeException("bass");
        float[] before = mixer.Read();
        float[] goal = { Math.Min(before[0], -14.5f), bass, -7.5f, 0.5f };
        int changed=0;
        try {
            for (; changed<goal.Length; changed++) mixer.Write(changed, goal[changed]);
            Confirm(mixer, goal);
            if (previous == null) previous = before;
            else for (int i=0; i<before.Length; i++) if (!Near(before[i], applied[i])) previous[i] = before[i];
            applied = goal;
            return goal;
        } catch {
            bool failed=false;
            for (int i=1; i<changed; i++) try { mixer.Write(i,before[i]); } catch { failed=true; }
            if (changed>0 && !failed) try { mixer.Write(0,before[0]); } catch { failed=true; }
            if (failed) throw new InvalidOperationException("Falha no ajuste e na reversão. Confira o canal virtual no VoiceMeeter.");
            throw;
        }
    }
    internal void Restore(IMixer mixer) {
        if (previous==null) return;
        float[] active=mixer.Read();
        int[] order={1,2,3,0};
        foreach (int i in order) if (Near(active[i],applied[i])) { mixer.Write(i,previous[i]); active[i]=previous[i]; }
        Confirm(mixer,active);
        previous=applied=null;
    }
}
internal sealed class MockMixer : IMixer {
    internal float[] Values={0,0,0,0};
    internal int FailsOn=-1;
    public float[] Read() { return (float[])Values.Clone(); }
    public void Write(int index, float value) {
        if (FailsOn==index) throw new InvalidOperationException("simulação");
        Values[index]=value;
    }
}

internal static class Program {
    [STAThread] private static int Main(string[] args) {
        if (args.Length==2 && (args[0]=="--self-test" || args[0]=="--inspect")) {
            try {
                string text;
                if (args[0]=="--self-test") text=Test();
                else using (var mixer=new Remote()) text="READ_OK " + Format(mixer.Read());
                File.WriteAllText(args[1],text); return 0;
            } catch (Exception e) { File.WriteAllText(args[1],"FALHA: "+e.Message); return 1; }
        }
        if (args.Length!=0) return 2;
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(Panel());
        return 0;
    }
    private static string Format(float[] v) {
        return String.Format("Volume: {0:0.0} dB   Grave: {1:0.0} dB\nMédios: {2:0.0} dB   Agudos: {3:0.0} dB", v[0],v[1],v[2],v[3]);
    }
    private static void Expect(bool b,string text) { if (!b) throw new Exception(text); }
    private static string Test() {
        var m=new MockMixer(); var p=new Preset();
        p.Apply(m,12); Expect(m.Values[0]==-14.5f && m.Values[1]==12 && m.Values[2]==-7.5f && m.Values[3]==0.5f, "preset");
        m.Values[2]=-3; p.Restore(m); Expect(m.Values[0]==0 && m.Values[1]==0 && m.Values[2]==-3 && m.Values[3]==0,"preserva mudança manual");
        m.Values[0]=-22; p.Apply(m,6); Expect(m.Values[0]==-22 && m.Values[1]==6,"não aumenta volume"); p.Restore(m);
        m.FailsOn=2; bool error=false; try { p.Apply(m,12); } catch (InvalidOperationException) { error=true; }
        Expect(error && m.Values[0]==-22 && m.Values[1]==0 && !p.CanRestore,"reversão parcial");
        error=false; try { p.Apply(m,13); } catch (ArgumentOutOfRangeException) { error=true; } Expect(error,"limite do EQ");
        using (var form=Panel()) { Expect(form.Controls.Count==7,"painel"); }
        return "SELF_TEST_OK: 6 verificações de preset, restauração, limites e interface.";
    }
    private static Form Panel() {
        var form=new Form { Text="OraculoX • Grave DJ", ClientSize=new Size(545,370), MinimumSize=new Size(561,409), StartPosition=FormStartPosition.CenterScreen, BackColor=Color.FromArgb(15,15,18), ForeColor=Color.White, Font=new Font("Segoe UI",10) };
        var title=new Label { Text="ORACULOX | GRAVE DJ", Bounds=new Rectangle(20,18,500,40), Font=new Font("Segoe UI",21,FontStyle.Bold), ForeColor=Color.FromArgb(255,86,106) };
        var notice=new Label { Text="VoiceMeeter Standard • entrada virtual\nO ajuste afeta todos os apps nessa entrada. Não muda o microfone nem as saídas.", Bounds=new Rectangle(23,66,495,58) };
        var caption=new Label { Text="Grave: +12 dB", Bounds=new Rectangle(23,135,495,24) };
        var slider=new TrackBar { Minimum=0, Maximum=12, Value=12, TickFrequency=2, Bounds=new Rectangle(20,167,490,40), AccessibleName="Grave em decibéis" };
        var status=new Label { Text="Abra o VoiceMeeter e clique em Aplicar. Reduza o volume dos fones antes de testar.", Bounds=new Rectangle(23,276,495,76) };
        var apply=new Button { Text="Aplicar Grave DJ", Bounds=new Rectangle(23,220,227,42), BackColor=Color.Maroon, UseVisualStyleBackColor=false, ForeColor=Color.White };
        var restore=new Button { Text="Restaurar ajustes", Bounds=new Rectangle(267,220,245,42), Enabled=false, BackColor=Color.FromArgb(48,48,52), UseVisualStyleBackColor=false, ForeColor=Color.White };
        var preset=new Preset();
        slider.ValueChanged+=(s,e)=>caption.Text="Grave: +"+slider.Value+" dB";
        apply.Click+=(s,e)=>{ try { using(var mixer=new Remote()) status.Text=Format(preset.Apply(mixer,slider.Value)); } catch(Exception ex) { status.Text=ex.Message; } restore.Enabled=preset.CanRestore; };
        restore.Click+=(s,e)=>{ try { using(var mixer=new Remote()) { preset.Restore(mixer); status.Text="Ajustes anteriores restaurados. Mudanças manuais preservadas."; } } catch(Exception ex) { status.Text=ex.Message; } restore.Enabled=preset.CanRestore; };
        form.Controls.AddRange(new Control[]{title,notice,caption,slider,status,apply,restore});
        return form;
    }
}
