using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace CISLauncherNative
{
    public class ProjectItem
    {
        public string Id;
        public string Name;
        public string Path;
        public bool Found;
        public string Type; // nextjs | laravel | node | unknown
        public int Port;
        public string StartCommand;
        public Process Proc;
        public int ErrorCount;
    }

    public class MainForm : Form
    {
        private readonly string _baseDir;
        private readonly string _logsDir;
        private readonly List<ProjectItem> _projects = new List<ProjectItem>();
        private readonly Dictionary<string, List<Tuple<string, string, string>>> _logs = new Dictionary<string, List<Tuple<string, string, string>>>();
        private string _selectedId = "estadisticas-2.0";

        // UI Controls
        private Label _lblLanIp;
        private Label _lblMysqlStatus;
        private Label _lblApacheStatus;
        private Button _btnMysqlStart, _btnMysqlStop;
        private Button _btnApacheStart, _btnApacheStop;
        private FlowLayoutPanel _projectsPanel;
        private Label _lblConsoleTitle;
        private ComboBox _cmbFilterLevel;
        private ComboBox _cmbSafeCmd;
        private RichTextBox _rtbLogs;
        private System.Windows.Forms.Timer _pollTimer;

        private readonly Dictionary<string, Panel> _cardPanels = new Dictionary<string, Panel>();
        private readonly Dictionary<string, Label> _cardBadges = new Dictionary<string, Label>();
        private readonly Dictionary<string, Button> _cardStartBtns = new Dictionary<string, Button>();
        private readonly Dictionary<string, Button> _cardStopBtns = new Dictionary<string, Button>();

        public MainForm()
        {
            _baseDir = AppDomain.CurrentDomain.BaseDirectory;
            _logsDir = Path.Combine(_baseDir, "logs");
            Directory.CreateDirectory(_logsDir);

            Text = "CIS Launcher — Servidor Local & XAMPP";
            Size = new Size(1240, 760);
            MinimumSize = new Size(920, 600);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(11, 17, 32);
            ForeColor = Color.FromArgb(226, 232, 240);
            Font = new Font("Segoe UI", 9f);
            DoubleBuffered = true;

            _logs["system"] = new List<Tuple<string, string, string>>();
            DiscoverProjects();
            BuildUi();
            RenderProjectCards();

            _pollTimer = new System.Windows.Forms.Timer { Interval = 2500 };
            _pollTimer.Tick += async (s, e) => await RefreshStatusAsync();
            _pollTimer.Start();

            Load += async (s, e) =>
            {
                AppendLog("system", "INFO", "CIS Launcher (Aplicación Nativa de Windows) iniciado.");
                await RefreshStatusAsync();
            };

            FormClosing += (s, e) =>
            {
                _pollTimer.Stop();
            };
        }

        private void BuildUi()
        {
            // Top Header (2-row responsive TableLayoutPanel — zero overlap at any DPI/width)
            var header = new Panel
            {
                Dock = DockStyle.Top,
                Height = 92,
                BackColor = Color.FromArgb(17, 24, 39),
                Padding = new Padding(14, 10, 14, 8)
            };

            var headerTopRow = new TableLayoutPanel
            {
                Dock = DockStyle.Top,
                Height = 32,
                ColumnCount = 2,
                RowCount = 1,
                BackColor = Color.Transparent,
                Margin = new Padding(0)
            };
            headerTopRow.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100f));
            headerTopRow.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));

            var lblTitle = new Label
            {
                Text = "CIS Launcher — Control de Servidor Local & XAMPP",
                UseMnemonic = false,
                AutoEllipsis = true,
                Font = new Font("Segoe UI", 11.5f, FontStyle.Bold),
                ForeColor = Color.White,
                Dock = DockStyle.Fill,
                TextAlign = ContentAlignment.MiddleLeft
            };
            headerTopRow.Controls.Add(lblTitle, 0, 0);

            _lblLanIp = new Label
            {
                Text = "IP Red LAN: " + GetLanIp(),
                UseMnemonic = false,
                AutoSize = true,
                BackColor = Color.FromArgb(30, 41, 59),
                ForeColor = Color.FromArgb(147, 197, 253),
                Font = new Font("Segoe UI", 8.5f, FontStyle.Bold),
                Padding = new Padding(10, 5, 10, 5),
                Margin = new Padding(8, 2, 0, 2),
                Anchor = AnchorStyles.Right
            };
            headerTopRow.Controls.Add(_lblLanIp, 1, 0);

            var headerActions = new FlowLayoutPanel
            {
                Dock = DockStyle.Bottom,
                Height = 36,
                FlowDirection = FlowDirection.LeftToRight,
                WrapContents = false,
                Padding = new Padding(0, 4, 0, 0),
                BackColor = Color.Transparent
            };

            var btnClean = MakeAutoButton("Limpiar Colgados", Color.FromArgb(217, 119, 6));
            btnClean.Click += async (s, e) => await CleanAndResetAllAsync();
            headerActions.Controls.Add(btnClean);

            var btnRebuildNext = MakeAutoButton("Reparar .next y Compilar", Color.FromArgb(79, 70, 229));
            btnRebuildNext.Click += async (s, e) => await CleanNextAndRebuildAsync();
            headerActions.Controls.Add(btnRebuildNext);

            var btnStartAll = MakeAutoButton("Iniciar Todos", Color.FromArgb(5, 150, 105));
            btnStartAll.Click += async (s, e) =>
            {
                foreach (var p in _projects.Where(x => x.Found))
                    await StartProjectAsync(p);
                await RefreshStatusAsync();
            };
            headerActions.Controls.Add(btnStartAll);

            var btnStopAll = MakeAutoButton("Detener Todos", Color.FromArgb(220, 38, 38));
            btnStopAll.Click += async (s, e) =>
            {
                foreach (var p in _projects)
                    await StopProjectAsync(p);
                await RefreshStatusAsync();
            };
            headerActions.Controls.Add(btnStopAll);

            var btnRefresh = MakeAutoButton("Actualizar", Color.FromArgb(51, 65, 85));
            btnRefresh.Click += async (s, e) => await RefreshStatusAsync();
            headerActions.Controls.Add(btnRefresh);

            header.Controls.Add(headerActions);
            header.Controls.Add(headerTopRow);
            Controls.Add(header);

            // Subtle bottom border for header
            var headerBorder = new Panel
            {
                Dock = DockStyle.Top,
                Height = 1,
                BackColor = Color.FromArgb(30, 41, 59)
            };
            Controls.Add(headerBorder);
            headerBorder.BringToFront();

            // Main SplitContainer
            var split = new SplitContainer
            {
                Size = new Size(1220, 640),
                Dock = DockStyle.Fill,
                SplitterWidth = 4,
                BackColor = Color.FromArgb(30, 41, 59),
                Panel1MinSize = 340,
                Panel2MinSize = 400
            };
            split.Panel1.BackColor = Color.FromArgb(11, 17, 32);
            split.Panel2.BackColor = Color.FromArgb(11, 17, 32);
            split.SplitterDistance = 420;
            Controls.Add(split);
            split.BringToFront();

            // Left Panel (XAMPP + Projects)
            var leftScroll = new Panel
            {
                Dock = DockStyle.Fill,
                AutoScroll = true,
                Padding = new Padding(12, 8, 12, 12),
                BackColor = Color.FromArgb(11, 17, 32)
            };

            _projectsPanel = new FlowLayoutPanel
            {
                Dock = DockStyle.Top,
                AutoSize = true,
                AutoSizeMode = AutoSizeMode.GrowAndShrink,
                FlowDirection = FlowDirection.TopDown,
                WrapContents = false,
                BackColor = Color.Transparent
            };

            // Dynamically resize cards when left panel width changes (zero clipping!)
            Action syncCardWidths = () =>
            {
                int targetWidth = Math.Max(300, leftScroll.ClientSize.Width - 28);
                _projectsPanel.SuspendLayout();
                foreach (Control ctrl in _projectsPanel.Controls)
                {
                    if (ctrl is Panel)
                    {
                        ctrl.Width = targetWidth;
                    }
                }
                _projectsPanel.ResumeLayout(true);
            };
            leftScroll.SizeChanged += (s, e) => syncCardWidths();
            Load += (s, e) => syncCardWidths();

            // XAMPP Section Header
            _projectsPanel.Controls.Add(MakeSectionLabel("SERVICIOS XAMPP"));

            // MySQL Card
            var mysqlCard = MakeXamppCard("MySQL (XAMPP)", out _lblMysqlStatus, out _btnMysqlStart, out _btnMysqlStop);
            _btnMysqlStart.Click += async (s, e) => { SelectContext("system"); await ControlXamppAsync("mysql", "start"); await RefreshStatusAsync(); };
            _btnMysqlStop.Click += async (s, e) => { SelectContext("system"); await ControlXamppAsync("mysql", "stop"); await RefreshStatusAsync(); };
            _projectsPanel.Controls.Add(mysqlCard);

            // Apache Card
            var apacheCard = MakeXamppCard("Apache (XAMPP)", out _lblApacheStatus, out _btnApacheStart, out _btnApacheStop);
            _btnApacheStart.Click += async (s, e) => { SelectContext("system"); await ControlXamppAsync("apache", "start"); await RefreshStatusAsync(); };
            _btnApacheStop.Click += async (s, e) => { SelectContext("system"); await ControlXamppAsync("apache", "stop"); await RefreshStatusAsync(); };
            _projectsPanel.Controls.Add(apacheCard);

            // Projects Section Header
            _projectsPanel.Controls.Add(MakeSectionLabel("PROYECTOS LOCALES"));

            leftScroll.Controls.Add(_projectsPanel);
            split.Panel1.Controls.Add(leftScroll);

            // Right Panel (Console & Logs)
            var rightWrap = new Panel
            {
                Dock = DockStyle.Fill,
                Padding = new Padding(8, 10, 12, 12),
                BackColor = Color.FromArgb(11, 17, 32)
            };

            var consoleCard = new Panel
            {
                Dock = DockStyle.Fill,
                BackColor = Color.FromArgb(15, 23, 42),
                Padding = new Padding(1)
            };

            // Console Header (TableLayoutPanel — title NEVER overlaps right controls)
            var consoleHead = new TableLayoutPanel
            {
                Dock = DockStyle.Top,
                Height = 46,
                ColumnCount = 2,
                RowCount = 1,
                BackColor = Color.FromArgb(17, 24, 39),
                Padding = new Padding(12, 7, 10, 7)
            };
            consoleHead.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100f));
            consoleHead.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));

            _lblConsoleTitle = new Label
            {
                Text = "Consola & Logs — Estadísticas 2.0 (Principal)",
                UseMnemonic = false,
                AutoEllipsis = true,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                ForeColor = Color.White,
                Dock = DockStyle.Fill,
                TextAlign = ContentAlignment.MiddleLeft
            };
            consoleHead.Controls.Add(_lblConsoleTitle, 0, 0);

            var headRight = new FlowLayoutPanel
            {
                AutoSize = true,
                WrapContents = false,
                FlowDirection = FlowDirection.LeftToRight,
                Anchor = AnchorStyles.Right,
                Margin = new Padding(6, 0, 0, 0),
                BackColor = Color.Transparent
            };

            var btnSysLogs = MakeAutoButton("Logs Sistema", Color.FromArgb(51, 65, 85));
            btnSysLogs.Click += (s, e) => SelectContext("system");
            headRight.Controls.Add(btnSysLogs);

            _cmbFilterLevel = new ComboBox
            {
                DropDownStyle = ComboBoxStyle.DropDownList,
                Width = 96,
                BackColor = Color.FromArgb(30, 41, 59),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Margin = new Padding(2, 3, 6, 0)
            };
            _cmbFilterLevel.Items.AddRange(new object[] { "Todos", "ERROR", "WARN" });
            _cmbFilterLevel.SelectedIndex = 0;
            _cmbFilterLevel.SelectedIndexChanged += (s, e) => RenderLogs();
            headRight.Controls.Add(_cmbFilterLevel);

            var btnClearLog = MakeAutoButton("Limpiar", Color.FromArgb(51, 65, 85));
            btnClearLog.Margin = new Padding(0);
            btnClearLog.Click += (s, e) =>
            {
                if (_logs.ContainsKey(_selectedId)) _logs[_selectedId].Clear();
                RenderLogs();
            };
            headRight.Controls.Add(btnClearLog);

            consoleHead.Controls.Add(headRight, 1, 0);

            // Console Output
            _rtbLogs = new RichTextBox
            {
                Dock = DockStyle.Fill,
                ReadOnly = true,
                BorderStyle = BorderStyle.None,
                BackColor = Color.FromArgb(15, 23, 42),
                ForeColor = Color.FromArgb(203, 213, 225),
                Font = new Font("Consolas", 9.5f),
                WordWrap = true
            };

            // Bottom Action Bar
            var cmdBar = new Panel
            {
                Dock = DockStyle.Bottom,
                Height = 46,
                BackColor = Color.FromArgb(17, 24, 39),
                Padding = new Padding(10, 8, 10, 8)
            };

            _cmbSafeCmd = new ComboBox
            {
                DropDownStyle = ComboBoxStyle.DropDownList,
                Dock = DockStyle.Fill,
                BackColor = Color.FromArgb(30, 41, 59),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 9.5f)
            };
            _cmbSafeCmd.Items.AddRange(new object[]
            {
                "Git Status (ver cambios)",
                "Limpiar .next y Recompilar (Next.js)",
                "Next.js Build (compilar producción)",
                "Laravel Optimize Clear",
                "Verificar versión Node / npm"
            });
            _cmbSafeCmd.SelectedIndex = 0;

            var btnExec = MakeButton("Ejecutar", Color.FromArgb(37, 99, 235), 95);
            btnExec.Dock = DockStyle.Right;
            btnExec.Click += (s, e) => RunSelectedMaintenanceCommand();

            var spacer = new Panel { Dock = DockStyle.Right, Width = 8 };
            cmdBar.Controls.Add(_cmbSafeCmd);
            cmdBar.Controls.Add(spacer);
            cmdBar.Controls.Add(btnExec);

            consoleCard.Controls.Add(_rtbLogs);
            consoleCard.Controls.Add(consoleHead);
            consoleCard.Controls.Add(cmdBar);

            rightWrap.Controls.Add(consoleCard);
            split.Panel2.Controls.Add(rightWrap);
        }

        private Label MakeSectionLabel(string text)
        {
            return new Label
            {
                Text = text,
                Font = new Font("Segoe UI", 8.5f, FontStyle.Bold),
                ForeColor = Color.FromArgb(148, 163, 184),
                AutoSize = true,
                Margin = new Padding(2, 8, 0, 4)
            };
        }

        private Button MakeAutoButton(string text, Color bg)
        {
            var btn = new Button
            {
                Text = text,
                UseMnemonic = false,
                BackColor = bg,
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                AutoSize = true,
                AutoSizeMode = AutoSizeMode.GrowAndShrink,
                Padding = new Padding(10, 4, 10, 4),
                MinimumSize = new Size(0, 29),
                Font = new Font("Segoe UI", 8.5f, FontStyle.Bold),
                Cursor = Cursors.Hand,
                Margin = new Padding(0, 0, 6, 0)
            };
            btn.FlatAppearance.BorderSize = 0;
            return btn;
        }

        private Button MakeButton(string text, Color bg, int width)
        {
            var btn = new Button
            {
                Text = text,
                UseMnemonic = false,
                BackColor = bg,
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Height = 30,
                Width = width,
                Font = new Font("Segoe UI", 8.5f, FontStyle.Bold),
                Cursor = Cursors.Hand,
                Margin = new Padding(0, 0, 6, 0)
            };
            btn.FlatAppearance.BorderSize = 0;
            return btn;
        }

        private Panel MakeXamppCard(string title, out Label badge, out Button btnStart, out Button btnStop)
        {
            var card = new Panel
            {
                Width = 380,
                Height = 84,
                BackColor = Color.FromArgb(17, 24, 39),
                Padding = new Padding(12, 10, 12, 10),
                Margin = new Padding(0, 0, 0, 8),
                Cursor = Cursors.Hand
            };
            card.Click += (s, e) => SelectContext("system");

            var topRow = new TableLayoutPanel
            {
                Dock = DockStyle.Top,
                Height = 26,
                ColumnCount = 2,
                RowCount = 1,
                BackColor = Color.Transparent,
                Margin = new Padding(0)
            };
            topRow.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100f));
            topRow.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));

            var lbl = new Label
            {
                Text = title,
                UseMnemonic = false,
                AutoEllipsis = true,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                ForeColor = Color.White,
                Dock = DockStyle.Fill,
                TextAlign = ContentAlignment.MiddleLeft
            };
            lbl.Click += (s, e) => SelectContext("system");
            topRow.Controls.Add(lbl, 0, 0);

            badge = new Label
            {
                Text = "VERIFICANDO...",
                UseMnemonic = false,
                Font = new Font("Segoe UI", 7.5f, FontStyle.Bold),
                ForeColor = Color.FromArgb(203, 213, 225),
                BackColor = Color.FromArgb(30, 41, 59),
                AutoSize = true,
                Padding = new Padding(6, 3, 6, 3),
                Anchor = AnchorStyles.Right
            };
            topRow.Controls.Add(badge, 1, 0);

            var btnRow = new FlowLayoutPanel
            {
                Dock = DockStyle.Bottom,
                Height = 32,
                FlowDirection = FlowDirection.LeftToRight,
                WrapContents = false,
                BackColor = Color.Transparent,
                Margin = new Padding(0)
            };

            btnStart = MakeAutoButton("Iniciar", Color.FromArgb(5, 150, 105));
            btnRow.Controls.Add(btnStart);

            btnStop = MakeAutoButton("Detener", Color.FromArgb(220, 38, 38));
            btnRow.Controls.Add(btnStop);

            card.Controls.Add(btnRow);
            card.Controls.Add(topRow);

            return card;
        }

        private void RenderProjectCards()
        {
            foreach (var p in _projects)
            {
                var card = new Panel
                {
                    Width = 380,
                    Height = 108,
                    BackColor = Color.FromArgb(17, 24, 39),
                    Padding = new Padding(12, 10, 12, 10),
                    Margin = new Padding(0, 0, 0, 8),
                    Cursor = Cursors.Hand
                };
                var proj = p;
                card.Click += (s, e) => SelectContext(proj.Id);

                var topRow = new TableLayoutPanel
                {
                    Dock = DockStyle.Top,
                    Height = 26,
                    ColumnCount = 2,
                    RowCount = 1,
                    BackColor = Color.Transparent,
                    Margin = new Padding(0)
                };
                topRow.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100f));
                topRow.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));

                var lbl = new Label
                {
                    Text = p.Name,
                    UseMnemonic = false,
                    AutoEllipsis = true,
                    Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                    ForeColor = Color.White,
                    Dock = DockStyle.Fill,
                    TextAlign = ContentAlignment.MiddleLeft
                };
                lbl.Click += (s, e) => SelectContext(proj.Id);
                topRow.Controls.Add(lbl, 0, 0);

                var badge = new Label
                {
                    Text = p.Found ? "DETENIDO" : "NO ENCONTRADO",
                    UseMnemonic = false,
                    Font = new Font("Segoe UI", 7.5f, FontStyle.Bold),
                    ForeColor = p.Found ? Color.FromArgb(203, 213, 225) : Color.FromArgb(248, 113, 113),
                    BackColor = p.Found ? Color.FromArgb(30, 41, 59) : Color.FromArgb(69, 26, 26),
                    AutoSize = true,
                    Padding = new Padding(6, 3, 6, 3),
                    Anchor = AnchorStyles.Right
                };
                topRow.Controls.Add(badge, 1, 0);

                var lblPath = new Label
                {
                    Text = p.Found ? p.Path : "No detectado en C:\\xampp\\htdocs\\laravel",
                    UseMnemonic = false,
                    AutoEllipsis = true,
                    Font = new Font("Segoe UI", 8f),
                    ForeColor = Color.FromArgb(148, 163, 184),
                    Dock = DockStyle.Top,
                    Height = 20,
                    TextAlign = ContentAlignment.MiddleLeft
                };
                lblPath.Click += (s, e) => SelectContext(proj.Id);

                var btnRow = new FlowLayoutPanel
                {
                    Dock = DockStyle.Bottom,
                    Height = 32,
                    FlowDirection = FlowDirection.LeftToRight,
                    WrapContents = false,
                    BackColor = Color.Transparent,
                    Margin = new Padding(0)
                };

                var btnStart = MakeAutoButton("Iniciar", Color.FromArgb(5, 150, 105));
                btnStart.Enabled = p.Found;
                btnStart.Click += async (s, e) => { SelectContext(proj.Id); await StartProjectAsync(proj); await RefreshStatusAsync(); };
                btnRow.Controls.Add(btnStart);

                var btnStop = MakeAutoButton("Detener", Color.FromArgb(220, 38, 38));
                btnStop.Enabled = false;
                btnStop.Click += async (s, e) => { SelectContext(proj.Id); await StopProjectAsync(proj); await RefreshStatusAsync(); };
                btnRow.Controls.Add(btnStop);

                var btnRestart = MakeAutoButton("Reiniciar", Color.FromArgb(51, 65, 85));
                btnRestart.Enabled = p.Found;
                btnRestart.Click += async (s, e) =>
                {
                    SelectContext(proj.Id);
                    await StopProjectAsync(proj);
                    await Task.Delay(1000);
                    await StartProjectAsync(proj);
                    await RefreshStatusAsync();
                };
                btnRow.Controls.Add(btnRestart);

                var btnOpen = MakeAutoButton("Abrir", Color.FromArgb(37, 99, 235));
                btnOpen.Margin = new Padding(0);
                btnOpen.Enabled = p.Found;
                btnOpen.Click += (s, e) =>
                {
                    try { Process.Start("http://localhost:" + proj.Port); } catch { }
                };
                btnRow.Controls.Add(btnOpen);

                card.Controls.Add(btnRow);
                card.Controls.Add(lblPath);
                card.Controls.Add(topRow);

                _cardPanels[p.Id] = card;
                _cardBadges[p.Id] = badge;
                _cardStartBtns[p.Id] = btnStart;
                _cardStopBtns[p.Id] = btnStop;
                _projectsPanel.Controls.Add(card);
            }
        }

        private void SelectContext(string id)
        {
            _selectedId = id;
            foreach (var kv in _cardPanels)
            {
                kv.Value.BackColor = kv.Key == id
                    ? Color.FromArgb(23, 37, 68)
                    : Color.FromArgb(17, 24, 39);
            }
            var proj = _projects.FirstOrDefault(x => x.Id == id);
            _lblConsoleTitle.Text = id == "system"
                ? "Consola & Logs — Sistema / XAMPP"
                : "Consola & Logs — " + (proj != null ? proj.Name : id);
            RenderLogs();
        }

        private void DiscoverProjects()
        {
            var roots = new[]
            {
                @"C:\xampp\htdocs\laravel\laravel",
                @"C:\xampp\htdocs\laravel",
                @"C:\xampp\htdocs"
            };

            var specs = new[]
            {
                Tuple.Create("estadisticas-2.0", "Estadísticas 2.0 (Principal)", 3000, @"^estadisticas-?2\.0$", @"C:\xampp\htdocs\laravel\laravel\estadisticas-cis\estadisticas-2.0"),
                Tuple.Create("snvs-daemon", "Motor SNVS / SESAL (DNI)", 9099, @"^estadisticas-?2\.0$", @"C:\xampp\htdocs\laravel\laravel\estadisticas-cis\estadisticas-2.0"),
                Tuple.Create("club-diabetico", "Club del Diabético", 8001, @"club.*dm|club.*diabet", @"C:\xampp\htdocs\laravel\laravel\clubdm1.6"),
                Tuple.Create("esfam", "ESFAM", 8002, @"esfam", ""),
                Tuple.Create("vacunacion", "Vacunación", 8003, @"vacuna|pai", ""),
                Tuple.Create("uta", "UTA (Vigilancia)", 8004, @"^uta($|[-_\s0-9])", "")
            };

            _projects.Clear();
            foreach (var s in specs)
            {
                string bestDir = FindLatestDir(roots, new Regex(s.Item4, RegexOptions.IgnoreCase), s.Item5);
                bool found = !string.IsNullOrEmpty(bestDir) && Directory.Exists(bestDir);
                string type = "unknown";
                string cmd = "";

                if (found)
                {
                    if (s.Item1 == "snvs-daemon")
                    {
                        string snvsScript = Path.Combine(bestDir, "scripts", "snvs", "sesal_daemon.cjs");
                        found = File.Exists(snvsScript);
                        type = "node";
                        cmd = "node scripts\\snvs\\sesal_daemon.cjs";
                    }
                    else
                    {
                        bool hasArtisan = false;
                        bool hasPkg = false;
                        try { hasArtisan = File.Exists(Path.Combine(bestDir, "artisan")); } catch { }
                        try { hasPkg = File.Exists(Path.Combine(bestDir, "package.json")); } catch { }

                        string pkg = "";
                        if (hasPkg)
                        {
                            try { pkg = File.ReadAllText(Path.Combine(bestDir, "package.json")); } catch { }
                        }

                        if (pkg.Contains("\"next\""))
                        {
                            type = "nextjs";
                            cmd = "npm.cmd run start";
                        }
                        else if (hasArtisan)
                        {
                            type = "laravel";
                            cmd = "php artisan serve --host=0.0.0.0 --port=" + s.Item3;
                        }
                        else if (hasPkg)
                        {
                            type = "node";
                            cmd = "npm.cmd run start";
                        }
                    }
                }

                var item = new ProjectItem
                {
                    Id = s.Item1,
                    Name = s.Item2,
                    Port = s.Item3,
                    Path = bestDir ?? "",
                    Found = found,
                    Type = type,
                    StartCommand = cmd
                };
                _projects.Add(item);
                if (!_logs.ContainsKey(item.Id))
                    _logs[item.Id] = new List<Tuple<string, string, string>>();
            }
        }

        private string FindLatestDir(string[] roots, Regex regex, string fallback)
        {
            var candidates = new List<DirectoryInfo>();
            if (!string.IsNullOrEmpty(fallback) && Directory.Exists(fallback))
                candidates.Add(new DirectoryInfo(fallback));

            foreach (var root in roots)
            {
                if (!Directory.Exists(root)) continue;
                try
                {
                    foreach (var d in Directory.GetDirectories(root))
                    {
                        var di = new DirectoryInfo(d);
                        if (regex.IsMatch(di.Name)) candidates.Add(di);
                        try
                        {
                            foreach (var sd in Directory.GetDirectories(d))
                            {
                                var sdi = new DirectoryInfo(sd);
                                if (regex.IsMatch(sdi.Name)) candidates.Add(sdi);
                            }
                        }
                        catch { }
                    }
                }
                catch { }
            }

            return candidates.OrderByDescending(c => c.LastWriteTimeUtc).Select(c => c.FullName).FirstOrDefault();
        }

        private string GetLanIp()
        {
            try
            {
                foreach (var ni in NetworkInterface.GetAllNetworkInterfaces())
                {
                    if (ni.OperationalStatus != OperationalStatus.Up) continue;
                    if (ni.NetworkInterfaceType == NetworkInterfaceType.Loopback) continue;
                    foreach (var ua in ni.GetIPProperties().UnicastAddresses)
                    {
                        if (ua.Address.AddressFamily == AddressFamily.InterNetwork)
                            return ua.Address.ToString();
                    }
                }
            }
            catch { }
            return "127.0.0.1";
        }

        private Task<Dictionary<int, int>> GetListeningPidsAsync(int[] ports)
        {
            return Task.Run(() =>
            {
                var map = new Dictionary<int, int>();
                var set = new HashSet<int>(ports);
                try
                {
                    var psi = new ProcessStartInfo("netstat", "-ano -p TCP")
                    {
                        RedirectStandardOutput = true,
                        UseShellExecute = false,
                        CreateNoWindow = true
                    };
                    using (var proc = Process.Start(psi))
                    {
                        string output = proc.StandardOutput.ReadToEnd();
                        proc.WaitForExit(3000);
                        foreach (var line in output.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries))
                        {
                            if (!line.Contains("LISTENING")) continue;
                            var parts = Regex.Split(line.Trim(), @"\s+");
                            if (parts.Length < 5) continue;
                            int colonIdx = parts[1].LastIndexOf(':');
                            if (colonIdx < 0) continue;
                            int port, pid;
                            if (int.TryParse(parts[1].Substring(colonIdx + 1), out port) &&
                                int.TryParse(parts[4], out pid) &&
                                set.Contains(port) && pid > 0 && !map.ContainsKey(port))
                            {
                                map[port] = pid;
                            }
                        }
                    }
                }
                catch { }
                return map;
            });
        }

        private async Task RefreshStatusAsync()
        {
            var allPorts = new List<int> { 3306, 80 };
            allPorts.AddRange(_projects.Select(p => p.Port));
            var pids = await GetListeningPidsAsync(allPorts.ToArray());

            if (IsDisposed) return;

            _lblLanIp.Text = "IP LAN: " + GetLanIp();

            bool mysqlUp = pids.ContainsKey(3306);
            _lblMysqlStatus.Text = mysqlUp ? "ACTIVO :3306 (PID " + pids[3306] + ")" : "APAGADO";
            _lblMysqlStatus.ForeColor = mysqlUp ? Color.FromArgb(52, 211, 153) : Color.FromArgb(248, 113, 113);
            _lblMysqlStatus.BackColor = mysqlUp ? Color.FromArgb(6, 78, 59) : Color.FromArgb(69, 26, 26);
            _btnMysqlStart.Enabled = !mysqlUp;
            _btnMysqlStop.Enabled = mysqlUp;

            bool apacheUp = pids.ContainsKey(80);
            _lblApacheStatus.Text = apacheUp ? "ACTIVO :80 (PID " + pids[80] + ")" : "APAGADO";
            _lblApacheStatus.ForeColor = apacheUp ? Color.FromArgb(52, 211, 153) : Color.FromArgb(248, 113, 113);
            _lblApacheStatus.BackColor = apacheUp ? Color.FromArgb(6, 78, 59) : Color.FromArgb(69, 26, 26);
            _btnApacheStart.Enabled = !apacheUp;
            _btnApacheStop.Enabled = apacheUp;

            foreach (var p in _projects)
            {
                bool up = pids.ContainsKey(p.Port);
                var badge = _cardBadges[p.Id];
                if (!p.Found)
                {
                    badge.Text = "NO ENCONTRADO";
                    badge.ForeColor = Color.FromArgb(248, 113, 113);
                    badge.BackColor = Color.FromArgb(69, 26, 26);
                    _cardStartBtns[p.Id].Enabled = false;
                    _cardStopBtns[p.Id].Enabled = false;
                }
                else if (up)
                {
                    badge.Text = "ONLINE :" + p.Port + " (PID " + pids[p.Port] + ")";
                    badge.ForeColor = Color.FromArgb(52, 211, 153);
                    badge.BackColor = Color.FromArgb(6, 78, 59);
                    _cardStartBtns[p.Id].Enabled = false;
                    _cardStopBtns[p.Id].Enabled = true;
                }
                else
                {
                    badge.Text = "DETENIDO";
                    badge.ForeColor = Color.FromArgb(203, 213, 225);
                    badge.BackColor = Color.FromArgb(30, 41, 59);
                    _cardStartBtns[p.Id].Enabled = true;
                    _cardStopBtns[p.Id].Enabled = false;
                }
            }
        }

        private async Task ControlXamppAsync(string service, string action)
        {
            await Task.Run(() =>
            {
                if (service == "mysql" || service == "all")
                {
                    if (action == "start")
                    {
                        if (File.Exists(@"C:\xampp\mysql\bin\mysqld.exe"))
                        {
                            AppendLog("system", "INFO", "Iniciando MySQL de XAMPP...");
                            Process.Start(new ProcessStartInfo(@"C:\xampp\mysql\bin\mysqld.exe", @"--defaults-file=C:\xampp\mysql\bin\my.ini --standalone")
                            {
                                WorkingDirectory = @"C:\xampp\mysql\bin",
                                UseShellExecute = false,
                                CreateNoWindow = true
                            });
                        }
                    }
                    else
                    {
                        AppendLog("system", "WARN", "Deteniendo MySQL de XAMPP...");
                        RunHidden("taskkill", "/IM mysqld.exe /F");
                    }
                }

                if (service == "apache" || service == "all")
                {
                    if (action == "start")
                    {
                        if (File.Exists(@"C:\xampp\apache\bin\httpd.exe"))
                        {
                            AppendLog("system", "INFO", "Iniciando Apache de XAMPP...");
                            Process.Start(new ProcessStartInfo(@"C:\xampp\apache\bin\httpd.exe")
                            {
                                WorkingDirectory = @"C:\xampp\apache\bin",
                                UseShellExecute = false,
                                CreateNoWindow = true
                            });
                        }
                    }
                    else
                    {
                        AppendLog("system", "WARN", "Deteniendo Apache de XAMPP...");
                        RunHidden("taskkill", "/IM httpd.exe /F");
                    }
                }
            });
            await Task.Delay(1000);
        }

        private async Task StartProjectAsync(ProjectItem proj)
        {
            if (!proj.Found || string.IsNullOrEmpty(proj.StartCommand)) return;

            var pids = await GetListeningPidsAsync(new[] { 3306, proj.Port });
            if (pids.ContainsKey(proj.Port))
            {
                AppendLog(proj.Id, "WARN", "El puerto " + proj.Port + " ya está activo (PID " + pids[proj.Port] + ").");
                return;
            }

            if (!pids.ContainsKey(3306))
            {
                AppendLog(proj.Id, "INFO", "MySQL apagado. Iniciando MySQL automáticamente...");
                await ControlXamppAsync("mysql", "start");
                await Task.Delay(1200);
            }

            AppendLog(proj.Id, "INFO", "Iniciando \"" + proj.Name + "\" -> " + proj.StartCommand);
            var psi = new ProcessStartInfo("cmd.exe", "/c " + proj.StartCommand)
            {
                WorkingDirectory = proj.Path,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding = Encoding.UTF8,
                UseShellExecute = false,
                CreateNoWindow = true
            };
            psi.EnvironmentVariables["PORT"] = proj.Port.ToString();
            string curPath = psi.EnvironmentVariables["PATH"] ?? "";
            if (!curPath.Contains(@"C:\Program Files\nodejs"))
                psi.EnvironmentVariables["PATH"] = @"C:\Program Files\nodejs;" + curPath;

            var proc = new Process { StartInfo = psi, EnableRaisingEvents = true };
            proc.OutputDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) AppendLog(proj.Id, Classify(e.Data, false), e.Data); };
            proc.ErrorDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) AppendLog(proj.Id, Classify(e.Data, true), e.Data); };
            proc.Exited += (s, e) => AppendLog(proj.Id, proc.ExitCode == 0 ? "INFO" : "ERROR", "Proceso finalizado con código " + proc.ExitCode);

            proc.Start();
            proc.BeginOutputReadLine();
            proc.BeginErrorReadLine();
            proj.Proc = proc;
        }

        private async Task StopProjectAsync(ProjectItem proj)
        {
            var pids = await GetListeningPidsAsync(new[] { proj.Port });
            if (proj.Proc != null && !proj.Proc.HasExited)
            {
                AppendLog(proj.Id, "WARN", "Deteniendo PID " + proj.Proc.Id + "...");
                await Task.Run(() => RunHidden("taskkill", "/PID " + proj.Proc.Id + " /T /F"));
                proj.Proc = null;
            }
            if (pids.ContainsKey(proj.Port))
            {
                AppendLog(proj.Id, "WARN", "Liberando puerto " + proj.Port + " (PID " + pids[proj.Port] + ")...");
                await Task.Run(() => RunHidden("taskkill", "/PID " + pids[proj.Port] + " /T /F"));
            }
            AppendLog(proj.Id, "INFO", "Servicio detenido.");
        }

        private async Task CleanAndResetAllAsync()
        {
            var confirm = MessageBox.Show(
                "¿Cerrar procesos colgados en puertos locales, iniciar XAMPP y levantar Estadísticas 2.0 con conexión limpia?",
                "Limpiar Colgados y Conexión Limpia",
                MessageBoxButtons.YesNo,
                MessageBoxIcon.Question
            );
            if (confirm != DialogResult.Yes) return;

            SelectContext("system");
            AppendLog("system", "WARN", "=== INICIANDO LIMPIEZA PROFUNDA Y CONEXIÓN LIMPIA ===");

            var portsToClean = new HashSet<int> { 3000, 8000 };
            foreach (var p in _projects) portsToClean.Add(p.Port);

            var pids = await GetListeningPidsAsync(portsToClean.ToArray());
            foreach (var kv in pids)
            {
                AppendLog("system", "WARN", "Cerrando proceso colgado en puerto " + kv.Key + " (PID " + kv.Value + ")...");
                await Task.Run(() => RunHidden("taskkill", "/PID " + kv.Value + " /T /F"));
            }

            var est = _projects.FirstOrDefault(x => x.Id == "estadisticas-2.0");
            if (est != null && est.Found)
            {
                string lockFile = Path.Combine(est.Path, ".next", "dev", "lock");
                if (File.Exists(lockFile))
                {
                    try { File.Delete(lockFile); AppendLog("system", "INFO", "Eliminado bloqueo .next\\dev\\lock."); } catch { }
                }
            }

            await ControlXamppAsync("all", "start");
            await Task.Delay(1200);

            if (est != null && est.Found)
            {
                await StartProjectAsync(est);
            }

            AppendLog("system", "INFO", "=== LIMPIEZA COMPLETADA ===");
            await RefreshStatusAsync();
        }

        private async Task CleanNextAndRebuildAsync()
        {
            var est = _projects.FirstOrDefault(x => x.Id == "estadisticas-2.0");
            if (est == null || !est.Found)
            {
                MessageBox.Show("No se encontró el proyecto Estadísticas 2.0.", "CIS Launcher", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }

            var confirm = MessageBox.Show(
                "¿Detener Estadísticas 2.0, borrar la caché .next corrupta, recompilar producción y reiniciar automáticamente?\n\nEsto suele tardar 1 a 2 minutos.",
                "Reparar .next y Recompilar",
                MessageBoxButtons.YesNo,
                MessageBoxIcon.Question
            );
            if (confirm != DialogResult.Yes) return;

            SelectContext(est.Id);
            AppendLog(est.Id, "WARN", "=== REPARANDO CACHÉ .next Y RECOMPILANDO ===");

            await StopProjectAsync(est);
            await Task.Delay(1000);

            string nextDir = Path.Combine(est.Path, ".next");
            if (Directory.Exists(nextDir))
            {
                AppendLog(est.Id, "WARN", "Eliminando carpeta .next...");
                bool deleted = await Task.Run(() =>
                {
                    try
                    {
                        Directory.Delete(nextDir, true);
                        return true;
                    }
                    catch (Exception ex)
                    {
                        AppendLog(est.Id, "ERROR", "No se pudo borrar .next completamente: " + ex.Message);
                        return false;
                    }
                });
                if (deleted) AppendLog(est.Id, "INFO", "Carpeta .next eliminada correctamente.");
            }

            AppendLog(est.Id, "INFO", "Ejecutando compilación de producción (npm.cmd run build)...");
            int exitCode = await Task.Run(() =>
            {
                var psi = new ProcessStartInfo("cmd.exe", "/c npm.cmd run build")
                {
                    WorkingDirectory = est.Path,
                    RedirectStandardOutput = true,
                    RedirectStandardError = true,
                    StandardOutputEncoding = Encoding.UTF8,
                    StandardErrorEncoding = Encoding.UTF8,
                    UseShellExecute = false,
                    CreateNoWindow = true
                };
                string curPath = psi.EnvironmentVariables["PATH"] ?? "";
                if (!curPath.Contains(@"C:\Program Files\nodejs"))
                    psi.EnvironmentVariables["PATH"] = @"C:\Program Files\nodejs;" + curPath;

                using (var proc = Process.Start(psi))
                {
                    proc.OutputDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) AppendLog(est.Id, "INFO", e.Data); };
                    proc.ErrorDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) AppendLog(est.Id, Classify(e.Data, true), e.Data); };
                    proc.BeginOutputReadLine();
                    proc.BeginErrorReadLine();
                    proc.WaitForExit();
                    return proc.ExitCode;
                }
            });

            if (exitCode == 0)
            {
                AppendLog(est.Id, "INFO", "=== COMPILACIÓN EXITOSA — INICIANDO SERVIDOR ===");
                await StartProjectAsync(est);
                await RefreshStatusAsync();
            }
            else
            {
                AppendLog(est.Id, "ERROR", "La compilación terminó con código " + exitCode + ". Revisa los logs arriba.");
            }
        }

        private async void RunSelectedMaintenanceCommand()
        {
            if (_cmbSafeCmd.SelectedIndex == 1)
            {
                await CleanNextAndRebuildAsync();
                return;
            }

            string cmd;
            switch (_cmbSafeCmd.SelectedIndex)
            {
                case 0: cmd = "git status -sb"; break;
                case 2: cmd = "npm.cmd run build"; break;
                case 3: cmd = "php artisan optimize:clear"; break;
                default: cmd = "node -v && npm.cmd -v"; break;
            }

            var proj = _projects.FirstOrDefault(x => x.Id == _selectedId);
            string cwd = (proj != null && proj.Found) ? proj.Path : _baseDir;
            string targetId = _selectedId;
            AppendLog(targetId, "INFO", "$ " + cmd);

            await Task.Run(() =>
            {
                var psi = new ProcessStartInfo("cmd.exe", "/c " + cmd)
                {
                    WorkingDirectory = cwd,
                    RedirectStandardOutput = true,
                    RedirectStandardError = true,
                    StandardOutputEncoding = Encoding.UTF8,
                    StandardErrorEncoding = Encoding.UTF8,
                    UseShellExecute = false,
                    CreateNoWindow = true
                };
                string curPath = psi.EnvironmentVariables["PATH"] ?? "";
                if (!curPath.Contains(@"C:\Program Files\nodejs"))
                    psi.EnvironmentVariables["PATH"] = @"C:\Program Files\nodejs;" + curPath;

                using (var proc = Process.Start(psi))
                {
                    proc.OutputDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) AppendLog(targetId, "INFO", e.Data); };
                    proc.ErrorDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) AppendLog(targetId, Classify(e.Data, true), e.Data); };
                    proc.BeginOutputReadLine();
                    proc.BeginErrorReadLine();
                    proc.WaitForExit();
                    AppendLog(targetId, proc.ExitCode == 0 ? "INFO" : "ERROR", "[exit " + proc.ExitCode + "]");
                }
            });
        }

        private void RunHidden(string exe, string args)
        {
            try
            {
                using (var p = Process.Start(new ProcessStartInfo(exe, args) { UseShellExecute = false, CreateNoWindow = true }))
                {
                    if (p != null) p.WaitForExit(5000);
                }
            }
            catch { }
        }

        private string Classify(string line, bool isErr)
        {
            string l = line.ToLowerInvariant();
            if (l.Contains("error") || l.Contains("exception") || l.Contains("fatal") || l.Contains("eaddrinuse") || l.Contains("failed"))
                return "ERROR";
            if (isErr || l.Contains("warn") || l.Contains("deprecated"))
                return "WARN";
            return "INFO";
        }

        private void AppendLog(string projectId, string level, string message)
        {
            if (InvokeRequired)
            {
                BeginInvoke(new Action(() => AppendLog(projectId, level, message)));
                return;
            }

            string ts = DateTime.Now.ToString("HH:mm:ss");
            if (!_logs.ContainsKey(projectId))
                _logs[projectId] = new List<Tuple<string, string, string>>();
            var list = _logs[projectId];
            list.Add(Tuple.Create(ts, level, message));
            if (list.Count > 500) list.RemoveAt(0);

            try
            {
                File.AppendAllText(Path.Combine(_logsDir, projectId + ".log"), "[" + ts + "] [" + level + "] " + message + Environment.NewLine, Encoding.UTF8);
            }
            catch { }

            if (projectId == _selectedId)
            {
                string filter = _cmbFilterLevel != null && _cmbFilterLevel.SelectedItem != null ? _cmbFilterLevel.SelectedItem.ToString() : "Todos";
                if (filter == "Todos" || filter == level)
                {
                    AppendColoredLine(ts, level, message);
                }
            }
        }

        private void AppendColoredLine(string ts, string level, string message)
        {
            _rtbLogs.SelectionStart = _rtbLogs.TextLength;
            _rtbLogs.SelectionLength = 0;
            _rtbLogs.SelectionColor = level == "ERROR"
                ? Color.FromArgb(248, 113, 113)
                : level == "WARN"
                ? Color.FromArgb(251, 191, 36)
                : Color.FromArgb(203, 213, 225);
            _rtbLogs.AppendText("[" + ts + "] [" + level + "] " + message + Environment.NewLine);
            _rtbLogs.ScrollToCaret();
        }

        private void RenderLogs()
        {
            _rtbLogs.Clear();
            if (!_logs.ContainsKey(_selectedId)) return;
            string filter = _cmbFilterLevel != null && _cmbFilterLevel.SelectedItem != null ? _cmbFilterLevel.SelectedItem.ToString() : "Todos";
            foreach (var item in _logs[_selectedId])
            {
                if (filter == "Todos" || filter == item.Item2)
                    AppendColoredLine(item.Item1, item.Item2, item.Item3);
            }
        }
    }

    static class Program
    {
        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            try
            {
                Application.Run(new MainForm());
            }
            catch (Exception ex)
            {
                try { File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "startup-error.log"), ex.ToString()); } catch { }
                MessageBox.Show(ex.ToString(), "Error al iniciar CIS Launcher", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }
    }
}
