using System.Linq;
using System.Windows;
using System.Windows.Controls;
using Sdi.Models;
using Sdi.Services;

namespace Sdi
{
    /// <summary>
    /// Главное окно SDI-приложения (1920x1080): слева — вертикальная полоска команд
    /// с графическими логотипами, справа — единая рабочая область (Frame).
    /// </summary>
    public partial class MainWindow : Window
    {
        private StackPanel _selectedEl;

        public MainWindow()
        {
            InitializeComponent();

            CharacterStore.Instance.StateChanged += RefreshHeaderStats;
            RefreshHeaderStats();

            _selectedEl = StackCharacters;
            NavigateToSection("Characters");
        }

        public void NavigateToEditor(CharacterModel? characterToEdit = null)
        {
            HighlightMenu(StackEditor);
            FrameArea.Navigate(new CharacterEditorPage(characterToEdit));
        }

        public void NavigateToSection(string sectionTag)
        {
            switch (sectionTag)
            {
                case "Characters":
                    HighlightMenu(StackCharacters);
                    FrameArea.Navigate(new CharactersListPage());
                    break;
                case "Shop":
                    HighlightMenu(StackShop);
                    FrameArea.Navigate(new ShopPage());
                    break;
                case "Editor":
                    HighlightMenu(StackEditor);
                    FrameArea.Navigate(new CharacterEditorPage());
                    break;
                case "Settings":
                    HighlightMenu(StackSettings);
                    FrameArea.Navigate(new SettingsPage());
                    break;
            }
        }

        private void HighlightMenu(StackPanel target)
        {
            if (_selectedEl != null)
            {
                _selectedEl.Style = (Style)FindResource("ElMenu");
            }
            _selectedEl = target;
            _selectedEl.Style = (Style)FindResource("SelectedButtonMenu");
        }

        private void SwithSelect(object sender, RoutedEventArgs e)
        {
            if (sender is Button button && button.Tag is string sectionTag)
            {
                NavigateToSection(sectionTag);
            }
        }

        private void BtnAddBonus_Click(object sender, RoutedEventArgs e)
        {
            CharacterStore.Instance.AddBonusCrystals(500);
        }

        private void RefreshHeaderStats()
        {
            var store = CharacterStore.Instance;
            TxtBalance.Text = $"{store.Balance:N0} ◊";
            var ownedCount = store.AllCharacters.Count(c => c.IsOwned);
            var shopCount = store.AllCharacters.Count(c => !c.IsOwned);
            TxtCollectionStats.Text = $"В отряде: {ownedCount} · В магазине: {shopCount}";
        }
    }
}
