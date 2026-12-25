using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

static class KalenLauncher
{
    [STAThread]
    static int Main(string[] args)
    {
        try
        {
            string directory = AppDomain.CurrentDomain.BaseDirectory;
            string core = Path.Combine(directory, "KalenRuntime.exe");
            if (!File.Exists(core)) return 1;
            List<string> arguments = new List<string> { "--no-sandbox" };
            foreach (string arg in args) arguments.Add(Quote(arg));
            ProcessStartInfo start = new ProcessStartInfo(core, string.Join(" ", arguments));
            start.UseShellExecute = false;
            start.WorkingDirectory = directory;
            start.EnvironmentVariables["PATH"] = directory + ";" + Environment.GetEnvironmentVariable("PATH");
            if (start.EnvironmentVariables.ContainsKey("ELECTRON_RUN_AS_NODE")) {
                start.EnvironmentVariables.Remove("ELECTRON_RUN_AS_NODE");
            }
            Process child = Process.Start(start);
            child.WaitForExit();
            return child.ExitCode;
        }
        catch (Exception error)
        {
            MessageBox.Show("Kalen no pudo iniciar: " + error.Message, "Kalen");
            return 1;
        }
    }

    static string Quote(string value)
    {
        if (string.IsNullOrEmpty(value)) return "\"\"";
        if (value.IndexOfAny(new[] { ' ', '\t', '"' }) < 0) return value;
        return "\"" + value.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";
    }
}
