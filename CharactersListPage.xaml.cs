using System.Linq;
using System.Windows;
using System.Windows.Controls;
using Sdi.Models;
using Sdi.Services;

namespace Sdi
{
    /// <summary>
    /// Страница 1.1 — список персонажей коллекции с характеристиками, поиском,
    /// фильтрацией по классу, прокачкой уровня и переходом к редактированию.
    /// </summary>
    public partial class CharactersListPage : Page
    {
        private bool _isInitialized;

        public CharactersListPage()
        {
            InitializeComponent();
            PopulateClassFilter();
            _isInitialized = true;
            RefreshList();
        }

        private void PopulateClassFilter()
        {
            CmbClassFilter.Items.Clear();
            CmbClassFilter.Items.Add("Все классы");
            var classes = CharacterStore.Instance.AllCharacters
                .Select(c => c.CharacterClass)
                .Distinct()
                .OrderBy(c => c);

            foreach (var cls in classes)
            {
                CmbClassFilter.Items.Add(cls);
            }
            CmbClassFilter.SelectedIndex = 0;
        }

        private void RefreshList()
        {
            if (!_isInitialized) return;

            var search = TxtSearch.Text;
            var roleFilter = CmbClassFilter.SelectedItem as string;
            var sortBy = (CmbSort.SelectedItem as ComboBoxItem)?.Content?.ToString();

            var items = CharacterStore.Instance.GetOwnedCharacters(search, roleFilter, sortBy).ToList();
            CharactersItemsControl.ItemsSource = items;

            var avgPower = items.Count > 0 ? (int)items.Average(i => i.PowerScore) : 0;
            TxtSubtitle.Text = $"Персонажей в коллекции: {items.Count} · Средний рейтинг мощи: {avgPower}";
        }

        private void FilterControl_Changed(object sender, RoutedEventArgs e)
        {
            RefreshList();
        }

        private void BtnUpgrade_Click(object sender, RoutedEventArgs e)
        {
            if (sender is Button btn && btn.Tag is CharacterModel character)
            {
                if (CharacterStore.Instance.UpgradeCharacterLevel(character, 350))
                {
                    TxtStatusNotice.Text = $"↑ {character.Name} повышен до ур. {character.Level}!";
                    RefreshList();
                }
                else
                {
                    MessageBox.Show(
                        "Недостаточно кристаллов (нужно 350 ◊) или достигнут максимальный 100 уровень.",
                        "Прокачка персонажа",
                        MessageBoxButton.OK,
                        MessageBoxImage.Information);
                }
            }
        }

        private void BtnEdit_Click(object sender, RoutedEventArgs e)
        {
            if (sender is Button btn && btn.Tag is CharacterModel character &&
                Window.GetWindow(this) is MainWindow mainWin)
            {
                mainWin.NavigateToEditor(character);
            }
        }

        private void BtnCreateNew_Click(object sender, RoutedEventArgs e)
        {
            if (Window.GetWindow(this) is MainWindow mainWin)
            {
                mainWin.NavigateToEditor(null);
            }
        }
    }
}
