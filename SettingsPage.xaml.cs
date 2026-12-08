using System.Windows;
using System.Windows.Controls;
using Sdi.Services;

namespace Sdi
{
    /// <summary>
    /// Страница настроек приложения: смена цветовой палитры в реальном времени,
    /// полноэкранный режим, экспорт данных в CSV и сброс к начальному набору.
    /// </summary>
    public partial class SettingsPage : Page
    {
        private readonly bool _isReady;

        public SettingsPage()
        {
            InitializeComponent();

            var store = CharacterStore.Instance;
            ChkSound.IsChecked = store.SoundEnabled;
            ChkHints.IsChecked = store.ShowHints;
            ChkFullscreen.IsChecked = store.FullscreenEnabled;

            foreach (ComboBoxItem item in CmbTheme.Items)
            {
                if (item.Tag?.ToString() == store.CurrentTheme)
                {
                    CmbTheme.SelectedItem = item;
                    break;
                }
            }
            if (CmbTheme.SelectedIndex < 0) CmbTheme.SelectedIndex = 0;

            _isReady = true;
        }

        private void CmbTheme_SelectionChanged(object sender, SelectionChangedEventArgs e)
        {
            if (!_isReady) return;
            if (CmbTheme.SelectedItem is ComboBoxItem item && item.Tag is string themeTag)
            {
                CharacterStore.Instance.ApplyTheme(themeTag);
                TxtSettingsStatus.Text = $"Применена цветовая палитра: {item.Content}";
            }
        }

        private void ChkFullscreen_Changed(object sender, RoutedEventArgs e)
        {
            if (!_isReady) return;
            var isFull = ChkFullscreen.IsChecked == true;
            CharacterStore.Instance.FullscreenEnabled = isFull;
            CharacterStore.Instance.Save();

            var win = Window.GetWindow(this);
            if (win != null)
            {
                win.WindowState = isFull ? WindowState.Maximized : WindowState.Normal;
            }
        }

        private void Option_Changed(object sender, RoutedEventArgs e)
        {
            if (!_isReady) return;
            var store = CharacterStore.Instance;
            store.SoundEnabled = ChkSound.IsChecked == true;
            store.ShowHints = ChkHints.IsChecked == true;
            store.Save();
            TxtSettingsStatus.Text = "Настройки сохранены.";
        }

        private void BtnExportCsv_Click(object sender, RoutedEventArgs e)
        {
            var path = CharacterStore.Instance.ExportReportToFile();
            TxtSettingsStatus.Text = $"Отчёт успешно выгружен в CSV: {path}";
        }

        private void BtnResetDefaults_Click(object sender, RoutedEventArgs e)
        {
            var confirm = MessageBox.Show(
                "Сбросить список персонажей, магазин и баланс (6 500 ◊) к заводским значениям?",
                "Сброс данных",
                MessageBoxButton.YesNo,
                MessageBoxImage.Warning);

            if (confirm == MessageBoxResult.Yes)
            {
                CharacterStore.Instance.ResetToDefaults();
                CmbTheme.SelectedIndex = 0;
                TxtSettingsStatus.Text = "Все персонажи и баланс восстановлены к стартовому состоянию.";
            }
        }
    }
}
