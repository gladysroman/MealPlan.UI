import { useState, type ComponentType } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useCurrentUser, useMeal } from '../hooks'
import ExplorePage from '../pages/ExplorePage'
import HomePage from '../pages/HomePage'
import ProfilePage from '../pages/ProfilePage'
import SettingsPage from '../pages/SettingsPage'
import ThisWeekPage from '../pages/ThisWeekPage'
import MealView from './MealView'
import TabBar from './TabBar'
import {
  defaultTabId,
  mealLinkTabId,
  panelElementId,
  tabElementId,
  visibleTabs,
  type TabDefinition,
  type TabId,
} from './tabs'

const PAGES: Record<TabId, ComponentType> = {
  home: HomePage,
  'this-week': ThisWeekPage,
  explore: ExplorePage,
  profile: ProfilePage,
  settings: SettingsPage,
}

type TabbedAppProps = {
  tabs: readonly TabDefinition[]
  initialTab: TabId
  mealId: string | undefined
}

const TabbedApp = ({ tabs, initialTab, mealId }: TabbedAppProps) => {
  const [activeTab, setActiveTab] = useState<TabId>(initialTab)
  const navigate = useNavigate()

  const changeTab = (tab: TabId) => {
    if (mealId) navigate('/')
    setActiveTab(tab)
  }

  return (
    <div className="min-h-screen bg-cream text-espresso">
      <header className="mx-auto max-w-5xl px-4 pt-4">
        <TabBar tabs={tabs} activeTab={activeTab} onTabChange={changeTab} />
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        {/* Visible panels stay mounted so page state survives tab switches. */}
        {tabs.map(({ id }) => {
          const Page = PAGES[id]
          return (
            <div
              key={id}
              role="tabpanel"
              id={panelElementId(id)}
              aria-labelledby={tabElementId(id)}
              hidden={id !== activeTab}
              tabIndex={0}
            >
              {id === activeTab && mealId ? (
                <MealView mealId={mealId} />
              ) : (
                <Page />
              )}
            </div>
          )
        })}
      </main>
    </div>
  )
}

const AppShell = () => {
  const { data: user, isPending } = useCurrentUser()
  const { mealId } = useParams()
  const [firstMealId] = useState(mealId)
  const firstMeal = useMeal(firstMealId)

  const [hasStarted, setHasStarted] = useState(false)
  const isStarting = isPending || firstMeal.isLoading
  if (!isStarting && !hasStarted) setHasStarted(true)

  if (isStarting && !hasStarted) {
    return (
      <div
        role="status"
        className="flex min-h-screen items-center justify-center bg-cream text-espresso"
      >
        Loading…
      </div>
    )
  }

  // If the sign-in check fails (for example the API is down), show the signed-out view.
  const signedIn = Boolean(user)
  const ownsFirstMeal = Boolean(
    user && firstMeal.data?.user_id === user.user_id,
  )

  // The key remounts the tabs when sign-in state changes, so the new state
  // starts on its own default tab, or on the tab the first meal link needs.
  return (
    <TabbedApp
      key={signedIn ? 'signed-in' : 'signed-out'}
      tabs={visibleTabs(signedIn)}
      initialTab={
        firstMealId === undefined
          ? defaultTabId(signedIn)
          : mealLinkTabId(signedIn, ownsFirstMeal)
      }
      mealId={mealId}
    />
  )
}

export default AppShell
