import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  GraduationCap, Presentation, ClipboardList,
  User, Mail, Lock, Eye, EyeOff, ArrowRight, Shield,
} from 'lucide-react';
import { RegisterRequestSchema } from '../../Schemas/RequestSchemas/authSchemas';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../i18n/LanguageContext';
import LanguageSwitcher from '../../shared/components/LanguageSwitcher';
import { ROUTES } from '../../routes/RoutePaths';

const ROLE_OPTIONS = [
  { value: 'student', icon: GraduationCap },
  { value: 'professor', icon: Presentation },
  { value: 'advisor', icon: ClipboardList },
];


const ROLE_DASHBOARD = {
  student: ROUTES.STUDENT.DASHBOARD,
  professor: ROUTES.PROFESSOR.DASHBOARD,
  advisor: ROUTES.ADVISOR.DASHBOARD,
  admin: ROUTES.ADMIN.DASHBOARD,
};

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register: registerUser, loading, error, registrationSuccess, clearError, resetRegistrationSuccess } = useAuth();
  const { t, isRtl } = useLanguage();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(RegisterRequestSchema),
    defaultValues: {
      role: 'student',
    },
  });

  const selectedRole = watch('role');

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (registrationSuccess) {
      resetRegistrationSuccess();
      navigate(ROUTES.LOGIN, { replace: true });
    }
  }, [registrationSuccess, navigate, resetRegistrationSuccess]);

  const onSubmit = (data) => {
    registerUser(data);
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-[#FDF7FF]"
      style={{
        background: `
          radial-gradient(141.42% 141.42% at 0% 0%, rgba(103, 80, 164, 0.05) 0%, rgba(103, 80, 164, 0) 50%),
          radial-gradient(141.42% 141.42% at 100% 0%, rgba(118, 91, 0, 0.03) 0%, rgba(118, 91, 0, 0) 50%),
          radial-gradient(141.42% 141.42% at 100% 100%, rgba(103, 80, 164, 0.05) 0%, rgba(103, 80, 164, 0) 50%),
          radial-gradient(141.42% 141.42% at 0% 100%, rgba(118, 91, 0, 0.03) 0%, rgba(118, 91, 0, 0) 50%),
          linear-gradient(0deg, #FDF7FF, #FDF7FF),
          #FFFFFF
        `,
      }}
    >
      <div className="flex max-w-[1100px] w-full h-[640px] bg-white shadow-sm rounded-2xl overflow-hidden">
        <div className="relative w-[550px] min-w-[550px] h-full flex flex-col justify-between p-8 overflow-hidden">
          <div className="absolute inset-0 bg-[url('/images/image.png')] bg-cover bg-center" />
          <div className="absolute inset-0 bg-[#4F378A]/80" />

          <div className="relative z-10">
            <h1 className="font-['Hanken_Grotesk'] font-bold text-5xl text-white tracking-[-0.96px]">
              Morshed
            </h1>
             <p className='opacity-50 text-white w-lg'>
              {t('auth.brandTagline')}
            </p>
          </div>

          <div className="relative z-10 space-y-2">
            <p className="font-['Hanken_Grotesk'] text-lg text-[#E0D2FF] max-w-[384px] leading-relaxed opacity-90">
              {t('auth.platformCaption')}
            </p>
            <div className="flex items-center gap-2">
              <Shield className='text-white' size={22} />
              <span className="font-['IBM_Plex_Sans'] font-semibold text-xs text-white/80 uppercase tracking-[1.2px]">
                {t('auth.privateSecure')}
              </span>
            </div>
          </div>
        </div>

        <div className="flex-1 px-16 py-[50.8px] overflow-y-auto">
          <div className="max-w-[422px]">
            <div className="flex items-start justify-between gap-3 pb-6">
              <div>
                <h2 className="font-['Hanken_Grotesk'] font-semibold text-3xl text-[#1D1B20]">
                  {t('auth.createAccount')}
                </h2>
                <p className="font-['Hanken_Grotesk'] text-base text-[#494551] mt-2">
                  {t('auth.signUpSubtitle')}
                </p>
              </div>
              <LanguageSwitcher />
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 pb-4">
              <div className="space-y-[4.5px]">
                <label className="font-['IBM_Plex_Sans'] font-semibold text-xs text-[#7A7582] uppercase tracking-[0.6px]">
                  {t('auth.selectRole')}
                </label>
                <div className="flex gap-[8px]">
                  {ROLE_OPTIONS.map((role) => {
                    const Icon = role.icon;
                    const isSelected = selectedRole === role.value;
                    return (
                      <button
                        key={role.value}
                        type="button"
                        onClick={() => setValue('role', role.value, { shouldValidate: true })}
                        className={`flex flex-col items-center gap-1 w-[99.5px] py-2 rounded-xl transition-colors ${
                          isSelected
                            ? 'bg-[#4F378A]/5 border-2 border-[#4F378A]'
                            : 'bg-[#F2ECF4] border-2 border-transparent'
                        }`}
                      >
                        <Icon
                          size={22}
                          className={isSelected ? 'text-[#4F378A]' : 'text-[#7A7582]'}
                        />
                        <span
                          className={`font-['Hanken_Grotesk'] font-bold text-[10px] leading-[15px] ${
                            isSelected ? 'text-[#4F378A]' : 'text-[#494551]'
                          }`}
                        >
                          {t(`auth.roles.${role.value}`)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {errors.role && (
                  <p className="text-red-500 text-xs mt-1">{errors.role.message}</p>
                )}
              </div>

              <div className="space-y-[4.5px]">
                <label className="font-['IBM_Plex_Sans'] font-semibold text-xs text-[#7A7582] uppercase tracking-[0.6px]">
                  {t('auth.fullName')}
                </label>
                <div className="relative">
                  <User size={20} className="absolute start-4 top-1/2 -translate-y-1/2 text-[#7A7582]" />
                  <input
                    {...register('name')}
                    type="text"
                    placeholder={t('auth.fullNamePlaceholder')}
                    className="w-full h-[50px] ps-12 pe-4 border border-[#CBC4D2] rounded-lg font-['Hanken_Grotesk'] text-base text-[#1D1B20] placeholder:text-[#CBC4D2] focus:outline-none focus:border-[#4F378A] transition-colors"
                  />
                </div>
                {errors.name && (
                  <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-[4.5px]">
                <label className="font-['IBM_Plex_Sans'] font-semibold text-xs text-[#7A7582] uppercase tracking-[0.6px]">
                  {t('auth.emailAddress')}
                </label>
                <div className="relative">
                  <Mail size={20} className="absolute start-4 top-1/2 -translate-y-1/2 text-[#7A7582]" />
                  <input
                    {...register('email')}
                    type="email"
                    placeholder={t('auth.emailPlaceholder')}
                    className="w-full h-[50px] ps-12 pe-4 border border-[#CBC4D2] rounded-lg font-['Hanken_Grotesk'] text-base text-[#1D1B20] placeholder:text-[#CBC4D2] focus:outline-none focus:border-[#4F378A] transition-colors"
                  />
                </div>
                {errors.email && (
                  <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-[4.5px]">
                <label className="font-['IBM_Plex_Sans'] font-semibold text-xs text-[#7A7582] uppercase tracking-[0.6px]">
                  {t('auth.universityId')}
                </label>
                <div className="relative">
                  <input
                    {...register('universityId')}
                    type="text"
                    placeholder={t('auth.universityIdPlaceholder')}
                    className="w-full h-[50px] px-4 border border-[#CBC4D2] rounded-lg font-['Hanken_Grotesk'] text-base text-[#1D1B20] placeholder:text-[#CBC4D2] focus:outline-none focus:border-[#4F378A] transition-colors"
                  />
                </div>
                {errors.universityId && (
                  <p className="text-red-500 text-xs mt-1">{errors.universityId.message}</p>
                )}
              </div>

              <div className="space-y-[4px]">
                <label className="font-['IBM_Plex_Sans'] font-semibold text-xs text-[#7A7582] uppercase tracking-[0.6px]">
                  {t('auth.password')}
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute start-4 top-1/2 -translate-y-1/2 text-[#7A7582]" />
                  <input
                    {...register('password')}
                    type={showPassword ? 'text' : 'password'}
                    placeholder={t('auth.passwordPlaceholder')}
                    className="w-full h-[50px] ps-12 pe-12 border border-[#CBC4D2] rounded-lg font-['Hanken_Grotesk'] text-base text-[#1D1B20] placeholder:text-[#CBC4D2] focus:outline-none focus:border-[#4F378A] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute end-4 top-1/2 -translate-y-1/2 text-[#7A7582]"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={22} /> : <Eye size={22} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
                )}
              </div>

              <div className="space-y-[4px]">
                <label className="font-['IBM_Plex_Sans'] font-semibold text-xs text-[#7A7582] uppercase tracking-[0.6px]">
                  {t('auth.confirmPassword')}
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute start-4 top-1/2 -translate-y-1/2 text-[#7A7582]" />
                  <input
                    {...register('confirmPassword')}
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder={t('auth.confirmPasswordPlaceholder')}
                    className="w-full h-[50px] ps-12 pe-12 border border-[#CBC4D2] rounded-lg font-['Hanken_Grotesk'] text-base text-[#1D1B20] placeholder:text-[#CBC4D2] focus:outline-none focus:border-[#4F378A] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute end-4 top-1/2 -translate-y-1/2 text-[#7A7582]"
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? <EyeOff size={22} /> : <Eye size={22} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-red-500 text-xs mt-1">{errors.confirmPassword.message}</p>
                )}
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
                  {typeof error === 'string' ? error : error.message || t('auth.registrationFailed')}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-14 bg-[#4F378A] rounded-lg text-white font-['Hanken_Grotesk'] font-bold text-base flex items-center justify-center gap-2 hover:bg-[#3E2A6E] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    {t('auth.createAccount')}
                    <ArrowRight size={13.33} className={`text-white ${isRtl ? 'rotate-180' : ''}`} />
                  </>
                )}
              </button>
            </form>

            <div className="pt-8 border-t border-[#E6E0E9]">
              <p className="text-center font-['Hanken_Grotesk'] text-sm text-[#494551]">
                {t('auth.alreadyHaveAccount')}{' '}
                <Link to={ROUTES.LOGIN} className="text-[#4F378A] font-bold hover:underline">
                  {t('auth.signIn')}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
