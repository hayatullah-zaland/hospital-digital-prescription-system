export default function UserAvatar({ user, className = 'h-12 w-12' }) {
  return <span aria-hidden="true" className={'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-accent-soft font-bold text-accent ' + className}>{user.avatar ? <img src={user.avatar} alt="" className="h-full w-full object-cover" /> : user.name?.slice(0, 1).toUpperCase()}</span>;
}
