using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Windows;
using System.Windows.Media;
using Sdi.Models;

namespace Sdi.Services
{
    public class AppStateSnapshot
    {
        public int Balance { get; set; } = 6500;
        public string CurrentTheme { get; set; } = "Dark";
        public bool SoundEnabled { get; set; } = true;
        public bool FullscreenEnabled { get; set; } = false;
        public bool ShowHints { get; set; } = true;
        public List<CharacterModel> Characters { get; set; } = new();
    }

    /// <summary>
    /// Единый сервис хранения состояния SDI-приложения (персонажи, магазин, баланс кристаллов,
    /// настройки и цветовая тема) с автосохранением в %LocalAppData%\SdiCharacterStudio\state.json.
    /// </summary>
    public sealed class CharacterStore
    {
        public static CharacterStore Instance { get; } = new CharacterStore();

        private readonly string _storageDir;
        private readonly string _storageFile;
        private int _balance = 6500;

        public ObservableCollection<CharacterModel> AllCharacters { get; } = new();

        public int Balance
        {
            get => _balance;
            private set
            {
                _balance = Math.Max(0, value);
                StateChanged?.Invoke();
            }
        }

        public string CurrentTheme { get; private set; } = "Dark";
        public bool SoundEnabled { get; set; } = true;
        public bool FullscreenEnabled { get; set; } = false;
        public bool ShowHints { get; set; } = true;

        public event Action? StateChanged;

        private CharacterStore()
        {
            _storageDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "SdiCharacterStudio");
            _storageFile = Path.Combine(_storageDir, "state.json");
            LoadOrSeed();
        }

        public IEnumerable<CharacterModel> GetOwnedCharacters(string? search = null, string? roleFilter = null, string? sortBy = null)
        {
            var query = AllCharacters.Where(c => c.IsOwned);

            if (!string.IsNullOrWhiteSpace(search))
            {
                var q = search.Trim().ToLowerInvariant();
                query = query.Where(c =>
                    c.Name.ToLowerInvariant().Contains(q) ||
                    c.CharacterClass.ToLowerInvariant().Contains(q) ||
                    c.Description.ToLowerInvariant().Contains(q));
            }

            if (!string.IsNullOrWhiteSpace(roleFilter) && roleFilter != "Все классы")
            {
                query = query.Where(c => string.Equals(c.CharacterClass, roleFilter, StringComparison.OrdinalIgnoreCase));
            }

            return sortBy switch
            {
                "По атаке" => query.OrderByDescending(c => c.Attack),
                "По здоровью" => query.OrderByDescending(c => c.Health),
                "По уровню" => query.OrderByDescending(c => c.Level),
                "По скорости" => query.OrderByDescending(c => c.Speed),
                _ => query.OrderByDescending(c => c.PowerScore)
            };
        }

        public IEnumerable<CharacterModel> GetShopCharacters(string? search = null)
        {
            var query = AllCharacters.Where(c => !c.IsOwned);
            if (!string.IsNullOrWhiteSpace(search))
            {
                var q = search.Trim().ToLowerInvariant();
                query = query.Where(c =>
                    c.Name.ToLowerInvariant().Contains(q) ||
                    c.CharacterClass.ToLowerInvariant().Contains(q));
            }
            return query.OrderBy(c => c.Price);
        }

        public (bool Success, string Message) TryBuyCharacter(CharacterModel character)
        {
            if (character.IsOwned)
            {
                return (false, $"Персонаж «{character.Name}» уже находится в вашей коллекции.");
            }

            if (Balance < character.Price)
            {
                var deficit = character.Price - Balance;
                return (false, $"Недостаточно кристаллов! Нужно ещё {deficit:N0} ◊.");
            }

            Balance -= character.Price;
            character.IsOwned = true;
            Save();
            StateChanged?.Invoke();
            return (true, $"Персонаж «{character.Name}» успешно приобретён и добавлен в коллекцию!");
        }

        public void AddBonusCrystals(int amount)
        {
            if (amount <= 0) return;
            Balance += amount;
            Save();
        }

        public (bool Success, string Message) SaveOrUpdateCharacter(CharacterModel draft, string? existingId = null)
        {
            if (string.IsNullOrWhiteSpace(draft.Name) || draft.Name.Trim().Length < 2)
            {
                return (false, "Введите корректное имя персонажа (минимум 2 символа).");
            }

            if (draft.Level < 1 || draft.Level > 100)
            {
                return (false, "Уровень персонажа должен быть в диапазоне от 1 до 100.");
            }

            if (!string.IsNullOrEmpty(existingId))
            {
                var target = AllCharacters.FirstOrDefault(c => c.Id == existingId);
                if (target != null)
                {
                    target.Name = draft.Name.Trim();
                    target.CharacterClass = draft.CharacterClass;
                    target.Level = draft.Level;
                    target.Health = draft.Health;
                    target.Attack = draft.Attack;
                    target.Defense = draft.Defense;
                    target.Speed = draft.Speed;
                    target.Price = draft.Price;
                    target.AccentKey = draft.AccentKey;
                    target.Description = draft.Description.Trim();
                    target.IsOwned = draft.IsOwned;
                    Save();
                    StateChanged?.Invoke();
                    return (true, $"Характеристики персонажа «{target.Name}» обновлены.");
                }
            }

            draft.Name = draft.Name.Trim();
            draft.Description = draft.Description.Trim();
            AllCharacters.Add(draft);
            Save();
            StateChanged?.Invoke();
            return (true, $"Новый персонаж «{draft.Name}» создан и сохранён!");
        }

        public bool UpgradeCharacterLevel(CharacterModel character, int cost = 350)
        {
            if (Balance < cost || character.Level >= 100)
            {
                return false;
            }

            Balance -= cost;
            character.Level += 1;
            character.Health += 85;
            character.Attack += 24;
            character.Defense += 18;
            character.Speed += 6;
            Save();
            StateChanged?.Invoke();
            return true;
        }

        public bool DeleteCharacter(CharacterModel character)
        {
            var removed = AllCharacters.Remove(character);
            if (removed)
            {
                Save();
                StateChanged?.Invoke();
            }
            return removed;
        }

        public void ResetToDefaults()
        {
            AllCharacters.Clear();
            foreach (var item in CreateDefaultCharacters())
            {
                AllCharacters.Add(item);
            }
            _balance = 6500;
            ApplyTheme("Dark");
            Save();
            StateChanged?.Invoke();
        }

        public void ApplyTheme(string themeName)
        {
            CurrentTheme = themeName;
            var app = Application.Current;
            if (app?.Resources != null)
            {
                if (themeName == "Light")
                {
                    SetBrush(app.Resources, "BrushBgApp", "#F4F5FA");
                    SetBrush(app.Resources, "BrushPanel", "#FFFFFF");
                    SetBrush(app.Resources, "BrushPanelHover", "#E9ECF5");
                    SetBrush(app.Resources, "BrushCard", "#FFFFFF");
                    SetBrush(app.Resources, "BrushCardBorder", "#D5DAE8");
                    SetBrush(app.Resources, "BrushText", "#191B26");
                    SetBrush(app.Resources, "BrushTextMuted", "#5E6478");
                }
                else if (themeName == "Cyber")
                {
                    SetBrush(app.Resources, "BrushBgApp", "#090D16");
                    SetBrush(app.Resources, "BrushPanel", "#101726");
                    SetBrush(app.Resources, "BrushPanelHover", "#1B263B");
                    SetBrush(app.Resources, "BrushCard", "#131C2E");
                    SetBrush(app.Resources, "BrushCardBorder", "#263B5E");
                    SetBrush(app.Resources, "BrushText", "#EAF2FF");
                    SetBrush(app.Resources, "BrushTextMuted", "#8CA2C4");
                }
                else
                {
                    SetBrush(app.Resources, "BrushBgApp", "#12121A");
                    SetBrush(app.Resources, "BrushPanel", "#1E1E2E");
                    SetBrush(app.Resources, "BrushPanelHover", "#2A2A3C");
                    SetBrush(app.Resources, "BrushCard", "#26263A");
                    SetBrush(app.Resources, "BrushCardBorder", "#3A3A52");
                    SetBrush(app.Resources, "BrushText", "#EDEDF2");
                    SetBrush(app.Resources, "BrushTextMuted", "#9A9AB0");
                }
            }

            foreach (var ch in AllCharacters)
            {
                ch.RefreshThemeBindings();
            }

            Save();
            StateChanged?.Invoke();
        }

        public string ExportReportToFile(string? customPath = null)
        {
            Directory.CreateDirectory(_storageDir);
            var targetPath = customPath ?? Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments),
                $"SDI_Characters_Report_{DateTime.Now:yyyyMMdd_HHmmss}.csv");

            var sb = new StringBuilder();
            sb.AppendLine("Имя;Класс;Уровень;Здоровье;Атака;Защита;Скорость;РейтингМощи;Статус;Цена");
            foreach (var c in AllCharacters)
            {
                var status = c.IsOwned ? "В коллекции" : "В магазине";
                sb.AppendLine($"{c.Name};{c.CharacterClass};{c.Level};{c.Health};{c.Attack};{c.Defense};{c.Speed};{c.PowerScore};{status};{c.Price}");
            }

            File.WriteAllText(targetPath, sb.ToString(), new UTF8Encoding(true));
            return targetPath;
        }

        public void Save()
        {
            try
            {
                Directory.CreateDirectory(_storageDir);
                var snapshot = new AppStateSnapshot
                {
                    Balance = Balance,
                    CurrentTheme = CurrentTheme,
                    SoundEnabled = SoundEnabled,
                    FullscreenEnabled = FullscreenEnabled,
                    ShowHints = ShowHints,
                    Characters = AllCharacters.ToList()
                };

                var options = new JsonSerializerOptions
                {
                    WriteIndented = true,
                    Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
                };
                File.WriteAllText(_storageFile, JsonSerializer.Serialize(snapshot, options), Encoding.UTF8);
            }
            catch
            {
                // Не прерываем работу UI при ограничениях файловой системы
            }
        }

        private void LoadOrSeed()
        {
            try
            {
                if (File.Exists(_storageFile))
                {
                    var json = File.ReadAllText(_storageFile, Encoding.UTF8);
                    var snapshot = JsonSerializer.Deserialize<AppStateSnapshot>(json);
                    if (snapshot != null && snapshot.Characters.Count > 0)
                    {
                        _balance = snapshot.Balance;
                        CurrentTheme = snapshot.CurrentTheme;
                        SoundEnabled = snapshot.SoundEnabled;
                        FullscreenEnabled = snapshot.FullscreenEnabled;
                        ShowHints = snapshot.ShowHints;
                        AllCharacters.Clear();
                        foreach (var c in snapshot.Characters)
                        {
                            AllCharacters.Add(c);
                        }
                        return;
                    }
                }
            }
            catch
            {
                // Если файл повреждён, пересоздаём стартовый набор
            }

            foreach (var c in CreateDefaultCharacters())
            {
                AllCharacters.Add(c);
            }
            _balance = 6500;
        }

        private static void SetBrush(ResourceDictionary resources, string key, string hex)
        {
            var color = (Color)ColorConverter.ConvertFromString(hex);
            resources[key] = new SolidColorBrush(color);
        }

        private static List<CharacterModel> CreateDefaultCharacters() => new()
        {
            new CharacterModel
            {
                Name = "Айронхарт",
                CharacterClass = "Страж",
                Level = 42,
                Health = 3200,
                Attack = 540,
                Defense = 780,
                Speed = 120,
                Price = 1800,
                IsOwned = true,
                AccentKey = "BrushAccent",
                Description = "Несокрушимый авангард цитадели. Принимает основной удар и защищает союзников щитом бастиона."
            },
            new CharacterModel
            {
                Name = "Лунара",
                CharacterClass = "Маг",
                Level = 38,
                Health = 2100,
                Attack = 910,
                Defense = 320,
                Speed = 240,
                Price = 2100,
                IsOwned = true,
                AccentKey = "BrushAccent2",
                Description = "Верховная заклинательница звёздного пламени с сокрушительным уроном по площади."
            },
            new CharacterModel
            {
                Name = "Тенебра",
                CharacterClass = "Убийца",
                Level = 45,
                Health = 1850,
                Attack = 1120,
                Defense = 260,
                Speed = 310,
                Price = 2650,
                IsOwned = true,
                AccentKey = "BrushGood",
                Description = "Мастер молниеносных критических атак из тени и мгновенного устранения целей."
            },
            new CharacterModel
            {
                Name = "Вулканус",
                CharacterClass = "Берсерк",
                Level = 40,
                Health = 2750,
                Attack = 830,
                Defense = 510,
                Speed = 180,
                Price = 1950,
                IsOwned = true,
                AccentKey = "BrushGold",
                Description = "Яростный воин пламени: чем дольше длится бой, тем сильнее его натиск."
            },
            // Персонажи в магазине (1.2 Покупка персонажей)
            new CharacterModel
            {
                Name = "Селестия",
                CharacterClass = "Целитель",
                Level = 35,
                Health = 2450,
                Attack = 480,
                Defense = 460,
                Speed = 225,
                Price = 1200,
                IsOwned = false,
                AccentKey = "BrushAccent2",
                Description = "Хранительница света, восстанавливающая здоровье отряда и снимающая негативные эффекты."
            },
            new CharacterModel
            {
                Name = "Кратос",
                CharacterClass = "Танк",
                Level = 50,
                Health = 4100,
                Attack = 790,
                Defense = 960,
                Speed = 135,
                Price = 2400,
                IsOwned = false,
                AccentKey = "BrushDanger",
                Description = "Легендарный титан арены с максимальным запасом брони и контрударом."
            },
            new CharacterModel
            {
                Name = "Игнис",
                CharacterClass = "Огнестрел",
                Level = 33,
                Health = 1950,
                Attack = 890,
                Defense = 290,
                Speed = 275,
                Price = 980,
                IsOwned = false,
                AccentKey = "BrushGood",
                Description = "Стрелок дальнего радиуса с пиротехническими боеприпасами и высокой мобильностью."
            },
            new CharacterModel
            {
                Name = "Ноктюрн",
                CharacterClass = "Некромант",
                Level = 47,
                Health = 2600,
                Attack = 1060,
                Defense = 430,
                Speed = 215,
                Price = 3150,
                IsOwned = false,
                AccentKey = "BrushGold",
                Description = "Повелитель эфира, похищающий жизненную силу врагов и призывающий призрачных стражей."
            }
        };
    }
}
