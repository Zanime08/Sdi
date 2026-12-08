using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using Sdi.Models;
using Sdi.Services;

namespace Sdi
{
    /// <summary>
    /// Страница 1.2 — магазин покупки персонажей с проверкой баланса кристаллов
    /// и мгновенным переносом героя в коллекцию игрока.
    /// </summary>
    public partial class ShopPage : Page
    {
        public ShopPage()
        {
            InitializeComponent();
            RefreshShop();
        }

        private void RefreshShop()
        {
            var store = CharacterStore.Instance;
            TxtShopBalance.Text = $"{store.Balance:N0} ◊";

            var items = store.GetShopCharacters(TxtShopSearch?.Text).ToList();
            ShopItemsControl.ItemsSource = items;
            TxtEmptyShop.Visibility = items.Count == 0 ? Visibility.Visible : Visibility.Collapsed;
            TxtShopSubtitle.Text = $"Доступно лотов для покупки: {items.Count}";
        }

        private void TxtShopSearch_TextChanged(object sender, TextChangedEventArgs e)
        {
            RefreshShop();
        }

        private void BtnBuy_Click(object sender, RoutedEventArgs e)
        {
            if (sender is Button btn && btn.Tag is CharacterModel character)
            {
                var (success, message) = CharacterStore.Instance.TryBuyCharacter(character);
                TxtPurchaseBanner.Text = message;
                TxtPurchaseBanner.Foreground = (Brush)FindResource(success ? "BrushGood" : "BrushDanger");
                RefreshShop();
            }
        }
    }
}
