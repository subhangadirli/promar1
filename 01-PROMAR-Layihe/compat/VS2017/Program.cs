using System;
using System.Diagnostics;
using System.IO;

namespace Promar.VS2017
{
    internal static class Program
    {
        private static int Main(string[] args)
        {
            var project = args.Length > 0 && string.Equals(args[0], "backoffice", StringComparison.OrdinalIgnoreCase)
                ? "Promar.BackOffice.Desktop"
                : "Promar.Pos.Wpf";
#if DEBUG
            const string configuration = "debug";
#else
            const string configuration = "release";
#endif
            var root = FindSolutionDirectory();
            if (root == null)
            {
                Console.Error.WriteLine("PROMAR solution directory was not found.");
                return 1;
            }

            var application = Path.Combine(root, "artifacts", "vs2017", "bin", project, configuration, project + ".exe");
            if (!File.Exists(application))
            {
                Console.Error.WriteLine("Build Promar.Resto.VS2017.sln before running PROMAR.");
                return 1;
            }

            try
            {
                var startup = new ProcessStartInfo
                {
                    FileName = application,
                    WorkingDirectory = Path.GetDirectoryName(application),
                    UseShellExecute = false
                };
                var runtime = Path.Combine(root, ".tools", "dotnet");
                if (File.Exists(Path.Combine(runtime, "dotnet.exe")))
                    startup.EnvironmentVariables["DOTNET_ROOT_X64"] = runtime;

                using (var process = Process.Start(startup))
                {
                    if (process == null) return 1;
                    process.WaitForExit();
                    return process.ExitCode;
                }
            }
            catch (Exception error)
            {
                Console.Error.WriteLine(error.Message);
                return 1;
            }
        }

        private static string FindSolutionDirectory()
        {
            for (var directory = new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
                directory != null; directory = directory.Parent)
            {
                if (File.Exists(Path.Combine(directory.FullName, "Promar.Resto.slnx")))
                    return directory.FullName;
            }
            return null;
        }
    }
}
