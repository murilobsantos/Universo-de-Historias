const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { publicGamification } = require('../gamification');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 50
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['reader', 'author', 'admin'],
    default: 'reader'
  },
  profile: {
    avatar: String,
    bio: String,
    background: String,
    backgroundImage: String,
    title: { type: String, maxlength: 48 },
    // Chave Pix de apoio direto ao autor (opt-in). Fica pública só na
    // página da história/fim do capítulo, onde o botão "Apoiar o autor"
    // aparece; fora do perfil público geral (getPublicProfile(false)).
    // A plataforma nunca recebe nem repassa o apoio.
    pixKey: { type: String, trim: true, maxlength: 120, default: '' },
    favoriteQuote: {
      text: { type: String, maxlength: 280 },
      source: { type: String, maxlength: 100 }
    },
    showcases: { type: [String], default: ['works', 'quote', 'badges'] },
    selectedBadges: [String],
    inventory: { type: [String], default: ['theme:cosmic', 'frame:aurora', 'showcase:library'] },
    equipped: {
      theme: { type: String, default: 'theme:cosmic' },
      frame: { type: String, default: 'frame:aurora' },
      showcase: { type: String, default: 'showcase:library' },
      banner: { type: String, default: '' },
      seal: { type: String, default: '' }
    },
    theme: {
      type: String,
      default: 'default'
    },
    badges: [String],
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  },
  stats: {
    storiesRead: { type: Number, default: 0 },
    storiesCreated: { type: Number, default: 0 },
    totalReads: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 }
  },
  economy: {
    coins: { type: Number, default: 100 },
    readChapters: { type: [String], default: [] },
    recentReads: {
      type: [{ storyId: String, chapterId: String, readAt: Date }],
      default: []
    }
  },
  // Gamificação persistida (docs/GAMIFICACAO.md). awardedEvents é o livro
  // de chaves idempotentes; dailyCoinGrants sustenta os tetos anti-farm.
  gamification: {
    xp: { type: Number, default: 0 },
    lifetimeCoinsEarned: { type: Number, default: 0 },
    awardedEvents: { type: [String], default: [] },
    dailyCoinGrants: {
      type: [{ day: String, source: String, coins: Number, _id: false }],
      default: []
    }
  },
  // Confirmação de idade mínima feita no cadastro (checkbox); não
  // guardamos data de nascimento. Contas antigas não têm o campo.
  ageConfirmedAt: { type: Date },
  resetPasswordTokenHash: { type: String, select: false },
  resetPasswordExpires: { type: Date, select: false },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Hash da senha antes de salvar
userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// Método para comparar senha
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Método para obter perfil público
// includePrivate=false (perfil público de outra pessoa) omite e-mail e
// economia; o padrão mantém o comportamento das rotas autenticadas.
userSchema.methods.getPublicProfile = function(includePrivate = true) {
  const profileData = this.profile?.toObject ? this.profile.toObject() : { ...this.profile };
  // A chave Pix só aparece onde o botão de apoio está (história/capítulo)
  // e para o próprio dono editar; não no perfil público geral.
  if (!includePrivate) delete profileData.pixKey;
  const profile = {
    _id: this._id,
    username: this.username,
    role: this.role,
    profile: profileData,
    stats: this.stats,
    // XP/nível/badges são parte da vitrine pública; o livro de eventos
    // (awardedEvents) e os tetos diários nunca saem do servidor.
    gamification: publicGamification(this),
    createdAt: this.createdAt
  };
  if (includePrivate) {
    profile.email = this.email;
    profile.economy = this.economy;
  }
  return profile;
};

module.exports = mongoose.model('User', userSchema);
