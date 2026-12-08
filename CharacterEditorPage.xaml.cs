using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using Sdi.Models;
using Sdi.Services;

namespace Sdi
{
    /// <summary>
    /// Страница конструктора / редактора персонажей с живым предпросмотром карточки,
    /// генератором случайных сборок и сохранением в общую коллекцию или магазин.
    /// </summary>
    public partial class CharacterEditorPage : Page
    {
        private readonly CharacterModel? _editingTarget;
        private readonly bool _isReady;
        private static readonly Random Rng = new();

        public CharacterEditorPage(CharacterModel? characterToEdit = null)
        {
            InitializeComponent();
            _editingTarget = characterToEdit;

            if (_editingTarget != null)
            {
                TxtEditorHeader.Text = $"Редактирование: {_editingTarget.Name}";
                TxtName.Text = _editingTarget.Name;
                SelectComboByContent(CmbClass, _editingTarget.CharacterClass);
                SelectComboByTag(CmbAccent, _editingTarget.AccentKey);
                SldLevel.Value = _editingTarget.Level;
                SldHealth.Value = _editingTarget.Health;
                SldAttack.Value = _editingTarget.Attack;
                SldDefense.Value = _editingTarget.Defense;
                SldSpeed.Value = _editingTarget.Speed;
                TxtPrice.Text = _editingTarget.Price.ToString();
                ChkIsOwned.IsChecked = _editingTarget.IsOwned;
                TxtDescription.Text = _editingTarget.Description;
                BtnDelete.Visibility = Visibility.Visible;
            }
            else
            {
                TxtName.Text = "А스트ра";
                TxtName.Text = "Астра";
                TxtDescription.Text = "Элитный боец авангарда, владеющий техникой эфирного клинка.";
            }

            _isReady = true;
            UpdateLivePreview();
        }

        private void SelectComboByContent(ComboBox combo, string value)
        {
            foreach (ComboBoxItem item in combo.Items)
            {
                if (string.Equals(item.Content?.ToString(), value, StringComparison.OrdinalIgnoreCase))
                {
                    combo.SelectedItem = item;
                    return;
                }
            }
        }

        private void SelectComboByTag(ComboBox combo, string tag)
        {
            foreach (ComboBoxItem item in combo.Items)
            {
                if (string.Equals(item.Tag?.ToString(), tag, StringComparison.OrdinalIgnoreCase))
                {
                    combo.SelectedItem = item;
                    return;
                }
            }
        }

        private void Slider_Changed(object sender, RoutedPropertyChangedEventArgs<double> e)
        {
            UpdateLivePreview();
        }

        private void FormField_Changed(object sender, RoutedEventArgs e)
        {
            UpdateLivePreview();
        }

        private CharacterModel BuildDraftFromForm()
        {
            int.TryParse(TxtPrice.Text, out var parsedPrice);
            var selectedAccent = (CmbAccent.SelectedItem as ComboBoxItem)?.Tag?.ToString() ?? "BrushAccent";
            var selectedClass = (CmbClass.SelectedItem as ComboBoxItem)?.Content?.ToString() ?? "Страж";

            return new CharacterModel
            {
                Name = TxtName.Text,
                CharacterClass = selectedClass,
                AccentKey = selectedAccent,
                Level = (int)SldLevel.Value,
                Health = (int)SldHealth.Value,
                Attack = (int)SldAttack.Value,
                Defense = (int)SldDefense.Value,
                Speed = (int)SldSpeed.Value,
                Price = Math.Max(100, parsedPrice),
                IsOwned = ChkIsOwned.IsChecked == true,
                Description = TxtDescription.Text
            };
        }

        private void UpdateLivePreview()
        {
            if (!_isReady) return;

            var draft = BuildDraftFromForm();
            LblLevel.Text = $"Уровень: {draft.Level}";
            LblHealth.Text = $"Здоровье (HP): {draft.Health}";
            LblAttack.Text = $"Атака (ATK): {draft.Attack}";
            LblDefense.Text = $"Защита (DEF): {draft.Defense}";
            LblSpeed.Text = $"Скорость (SPD): {draft.Speed}";

            PreviewInitial.Text = draft.AvatarInitial;
            PreviewEllipse.Fill = draft.AvatarBrush;
            PreviewName.Text = string.IsNullOrWhiteSpace(draft.Name) ? "Без имени" : draft.Name;
            PreviewClassLevel.Text = draft.ClassAndLevel;
            PreviewDescription.Text = string.IsNullOrWhiteSpace(draft.Description)
                ? "Добавьте краткое описание боевых навыков персонажа."
                : draft.Description;
            PreviewPower.Text = $"Рейтинг мощи: {draft.PowerScore:N0}";
            PreviewHp.Text = $"HP: {draft.Health}";
            PreviewAtk.Text = $"ATK: {draft.Attack}";
            PreviewDef.Text = $"DEF: {draft.Defense}";
            PreviewSpd.Text = $"SPD: {draft.Speed}";
            PreviewDestination.Text = draft.IsOwned
                ? "Назначение: Раздел «1.1 Персонажи»"
                : $"Назначение: Раздел «1.2 Магазин» ({draft.FormattedPrice})";
            PreviewDestination.Foreground = (Brush)FindResource(draft.IsOwned ? "BrushGood" : "BrushGold");
        }

        private void BtnRandomize_Click(object sender, RoutedEventArgs e)
        {
            string[] names = { "Валькирия", "Орион", "Солярис", "Зефир", "Моргана", "Арктурус", "Сильвана", "Кронос" };
            string[] bios =
            {
                "Мастер тактического прорыва, усиливающий критический шанс союзников.",
                "Повелитель арканных штормов, способный переломить ход сражения.",
                "Неуловимый дуэлянт с молниеносной серией контратак.",
                "Страж древнего ордена с несокрушимым энергетическим барьером."
            };

            TxtName.Text = names[Rng.Next(names.Length)];
            CmbClass.SelectedIndex = Rng.Next(CmbClass.Items.Count);
            CmbAccent.SelectedIndex = Rng.Next(CmbAccent.Items.Count);
            SldLevel.Value = Rng.Next(20, 65);
            SldHealth.Value = Rng.Next(30, 95) * 50;
            SldAttack.Value = Rng.Next(35, 140) * 10;
            SldDefense.Value = Rng.Next(20, 100) * 10;
            SldSpeed.Value = Rng.Next(22, 70) * 5;
            TxtPrice.Text = (Rng.Next(9, 36) * 100).ToString();
            TxtDescription.Text = bios[Rng.Next(bios.Length)];
            UpdateLivePreview();
        }

        private void BtnSave_Click(object sender, RoutedEventArgs e)
        {
            var draft = BuildDraftFromForm();
            var (success, message) = CharacterStore.Instance.SaveOrUpdateCharacter(draft, _editingTarget?.Id);
            if (!success)
            {
                MessageBox.Show(message, "Проверка данных", MessageBoxButton.OK, MessageBoxImage.Warning);
                return;
            }

            if (Window.GetWindow(this) is MainWindow mainWin)
            {
                mainWin.NavigateToSection(draft.IsOwned ? "Characters" : "Shop");
            }
        }

        private void BtnDelete_Click(object sender, RoutedEventArgs e)
        {
            if (_editingTarget == null) return;

            var confirm = MessageBox.Show(
                $"Удалить персонажа «{_editingTarget.Name}» из базы данных?",
                "Подтверждение удаления",
                MessageBoxButton.YesNo,
                MessageBoxImage.Question);

            if (confirm == MessageBoxResult.Yes)
            {
                CharacterStore.Instance.DeleteCharacter(_editingTarget);
                if (Window.GetWindow(this) is MainWindow mainWin)
                {
                    mainWin.NavigateToSection("Characters");
                }
            }
        }
    }
}
