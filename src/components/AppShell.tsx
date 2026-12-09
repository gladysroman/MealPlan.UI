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
  type TabName,
} from './tabs'

const PAGES: Record<TabName, ComponentType> = {
  home: HomePage,
  'this-week': ThisWeekPage,
  explore: ExplorePage,
  profile: ProfilePage,
  settings: SettingsPage,
}

type TabbedAppProps = {
  tabs: readonly TabDefinition[]
  initialTab: TabName
  mealId: string | undefined
}

const TabbedApp = ({ tabs, initialTab, mealId }: TabbedAppProps) => {
  const [activeTab, setActiveTab] = useState<TabName>(initialTab)
  const navigate = useNavigate()

  const changeTab = (tab: TabName) => {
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
  const { data: user, isPending: isCheckingSignIn } = useCurrentUser()
  const { mealId } = useParams()
  const [linkedMealId] = useState(mealId)
  const linkedMeal = useMeal(linkedMealId)

  const [hasChosenStartingTab, setHasChosenStartingTab] = useState(false)
  const isFindingStartingTab = isCheckingSignIn || linkedMeal.isLoading
  if (!isFindingStartingTab && !hasChosenStartingTab)
    setHasChosenStartingTab(true)

  if (isFindingStartingTab && !hasChosenStartingTab) {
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
  const ownsLinkedMeal = Boolean(
    user && linkedMeal.data?.user_id === user.user_id,
  )

  // The key remounts the tabs when sign-in state changes, so the new state
  // starts on its own default tab, or on the tab the linked meal needs.
  return (
    <TabbedApp
      key={signedIn ? 'signed-in' : 'signed-out'}
      tabs={visibleTabs(signedIn)}
      initialTab={
        linkedMealId === undefined
          ? defaultTabId(signedIn)
          : mealLinkTabId(signedIn, ownsLinkedMeal)
      }
      mealId={mealId}
    />
  )
}

export default AppShell
