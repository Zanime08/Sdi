using System;
using System.ComponentModel;
using System.Runtime.CompilerServices;
using System.Text.Json.Serialization;
using System.Windows.Media;

namespace Sdi.Models
{
    /// <summary>
    /// Модель игрового персонажа с поддержкой уведомлений об изменениях (INotifyPropertyChanged)
    /// и сериализации в JSON.
    /// </summary>
    public class CharacterModel : INotifyPropertyChanged
    {
        private string _id = Guid.NewGuid().ToString("N");
        private string _name = string.Empty;
        private string _characterClass = "Страж";
        private int _level = 1;
        private int _health = 1000;
        private int _attack = 250;
        private int _defense = 200;
        private int _speed = 120;
        private int _price = 1000;
        private bool _isOwned = true;
        private string _accentKey = "BrushAccent";
        private string _description = string.Empty;

        public string Id
        {
            get => _id;
            set { _id = value; OnPropertyChanged(); }
        }

        public string Name
        {
            get => _name;
            set
            {
                _name = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(AvatarInitial));
            }
        }

        public string CharacterClass
        {
            get => _characterClass;
            set
            {
                _characterClass = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(ClassAndLevel));
            }
        }

        public int Level
        {
            get => _level;
            set
            {
                _level = Math.Clamp(value, 1, 100);
                OnPropertyChanged();
                OnPropertyChanged(nameof(ClassAndLevel));
                OnPropertyChanged(nameof(PowerScore));
            }
        }

        public int Health
        {
            get => _health;
            set
            {
                _health = Math.Max(100, value);
                OnPropertyChanged();
                OnPropertyChanged(nameof(PowerScore));
            }
        }

        public int Attack
        {
            get => _attack;
            set
            {
                _attack = Math.Max(10, value);
                OnPropertyChanged();
                OnPropertyChanged(nameof(PowerScore));
            }
        }

        public int Defense
        {
            get => _defense;
            set
            {
                _defense = Math.Max(10, value);
                OnPropertyChanged();
                OnPropertyChanged(nameof(PowerScore));
            }
        }

        public int Speed
        {
            get => _speed;
            set
            {
                _speed = Math.Max(10, value);
                OnPropertyChanged();
                OnPropertyChanged(nameof(PowerScore));
            }
        }

        public int Price
        {
            get => _price;
            set
            {
                _price = Math.Max(0, value);
                OnPropertyChanged();
                OnPropertyChanged(nameof(FormattedPrice));
            }
        }

        public bool IsOwned
        {
            get => _isOwned;
            set
            {
                _isOwned = value;
                OnPropertyChanged();
            }
        }

        public string AccentKey
        {
            get => _accentKey;
            set
            {
                _accentKey = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(AvatarBrush));
            }
        }

        public string Description
        {
            get => _description;
            set
            {
                _description = value;
                OnPropertyChanged();
            }
        }

        [JsonIgnore]
        public string AvatarInitial =>
            string.IsNullOrWhiteSpace(Name) ? "?" : Name.Trim()[0].ToString().ToUpperInvariant();

        [JsonIgnore]
        public string ClassAndLevel => $"{CharacterClass} · ур. {Level}";

        [JsonIgnore]
        public string FormattedPrice => $"{Price:N0} ◊";

        [JsonIgnore]
        public int PowerScore => (Health / 4) + (Attack * 2) + (int)(Defense * 1.5) + (Speed * 2) + (Level * 15);

        [JsonIgnore]
        public Brush AvatarBrush
        {
            get
            {
                if (System.Windows.Application.Current?.TryFindResource(AccentKey) is Brush b)
                {
                    return b;
                }
                return new SolidColorBrush(Color.FromRgb(255, 179, 71));
            }
        }

        public event PropertyChangedEventHandler? PropertyChanged;

        public void RefreshThemeBindings()
        {
            OnPropertyChanged(nameof(AvatarBrush));
        }

        protected void OnPropertyChanged([CallerMemberName] string? propertyName = null)
        {
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(propertyName));
        }
    }
}
