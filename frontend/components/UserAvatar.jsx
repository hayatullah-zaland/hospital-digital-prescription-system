export default function UserAvatar({ user, round = false, className = 'h-12 w-12' }) {
  return <span aria-hidden="true" className={'user-avatar inline-flex shrink-0 items-center justify-center overflow-hidden bg-accent-soft font-bold text-accent ' + (round ? 'rounded-full ' : 'rounded-2xl ') + className}>{user.avatar ? <img src={user.avatar} alt="" className="h-full w-full object-cover" /> : user.name?.slice(0, 1).toUpperCase()}</span>;
}
