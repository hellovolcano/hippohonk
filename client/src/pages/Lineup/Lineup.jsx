import { useState, useEffect, useRef } from 'react'
import BandList from '../../components/band-list'
import BandReviewTable from '../../components/band-review-table'
import Button from '../../components/common/forms/button'
import { useAuth } from '../../auth'
import { confirmAndRemoveFromLineup } from '../../utils/lineups'

import { useParams } from 'react-router-dom'
import './lineup.css'

const fetchLineup = async (festivalId) => {
    const res = await fetch('/api/lineups/' + festivalId)
    if (!res.ok) throw new Error('Failed to load lineup')
    return res.json()
}


const SingleLineup = props => {
    const { slug } = useParams()
    const { isLoggedIn, isReviewer, isAdmin } = useAuth()

    const [bands, setBands] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [title, setTitle] = useState('')
    const [festivalId, setFestivalId] = useState(null)
    const [reviewMode, setReviewMode] = useState(false)
    const [reviewState, setReviewState] = useState({ dirtyCount: 0, saving: false })
    const [hideOtherReviewers, setHideOtherReviewers] = useState(false)
    const [listeningPartyMode, setListeningPartyMode] = useState(false)
    const [exitingReview, setExitingReview] = useState(false)
    const [hideRatedByMe, setHideRatedByMe] = useState(false)
    const reviewTableRef = useRef(null)

    const toggleListeningPartyMode = () => {
        setListeningPartyMode((mode) => !mode)
        // Listening Party Mode needs every reviewer's column visible to enter
        // their ratings, so it doesn't make sense alongside this.
        setHideOtherReviewers(false)
    }


    useEffect(() => {

        fetch('/api/festivals/' + slug)
            .then((response) => response.json())
            .then((data) => {

                const fest_id = data.id
                setTitle(data.name)
                setFestivalId(fest_id)

                return fetchLineup(fest_id).then((data) => {
                    setBands(data)
                    setIsLoading(false)
                })
            })
            .catch((err) => {
                console.log(err.message)
            })
    }, [slug])

    const canReview = isLoggedIn && isReviewer

    // List view: nothing local to preserve, so just drop the row.
    const removeFromLineup = async (band) => {
        try {
            const removed = await confirmAndRemoveFromLineup(band)
            if (removed) setBands((prev) => prev.filter((b) => b.id !== band.id))
        } catch (err) {
            console.log(err.message)
            window.alert(err.message)
        }
    }

    // The review table keeps its own working copy of the bands (edits, new
    // rows, removals, ratings), and `bands` here isn't touched while it's open,
    // since a new `bands` array would reset the table mid-edit. So on the way
    // out we flush any not-yet-auto-saved edits, then re-fetch the lineup, so
    // the list view (names, average ratings, order, removed bands) is current.
    const toggleReviewMode = async () => {
        if (!reviewMode) {
            setReviewMode(true)
            return
        }

        setExitingReview(true)
        try {
            const saved = await (reviewTableRef.current?.save() ?? true)
            // Stay in review mode so the table's save error stays visible and
            // the unsaved edits aren't thrown away.
            if (!saved) return

            setIsLoading(true)
            setReviewMode(false)
            setBands(await fetchLineup(festivalId))
        } catch (err) {
            console.log(err.message)
        } finally {
            setIsLoading(false)
            setExitingReview(false)
        }
    }

    return(
        <div>
            {canReview && (
                <div className={`lineup-toolbar${reviewMode ? " lineup-toolbar--review" : ""}`}>
                    <div className="lineup-toolbar-left">
                        {reviewMode && (
                            <>
                                <Button onClick={() => reviewTableRef.current?.addRow()}>+ Add Band</Button>
                                <span className="toolbar-divider" aria-hidden="true" />
                                {!listeningPartyMode && (
                                    <Button onClick={() => setHideOtherReviewers((v) => !v)}>
                                        {hideOtherReviewers ? "Show All Reviewers" : "Hide Other Reviewers"}
                                    </Button>
                                )}
                                {isAdmin && (
                                    <Button variant="accent" onClick={toggleListeningPartyMode}>
                                        {listeningPartyMode ? "Exit Listening Party Mode" : "Listening Party Mode"}
                                    </Button>
                                )}
                                <label className="toolbar-checkbox">
                                    <input
                                        type="checkbox"
                                        checked={hideRatedByMe}
                                        onChange={(e) => setHideRatedByMe(e.target.checked)}
                                    />
                                    Hide bands I've rated
                                </label>
                            </>
                        )}
                    </div>

                    <div className="lineup-toolbar-right">
                        {reviewMode && (
                            <Button
                                variant="secondary"
                                onClick={() => reviewTableRef.current?.save()}
                                disabled={reviewState.saving || reviewState.dirtyCount === 0}
                            >
                                {reviewState.saving
                                    ? "Saving…"
                                    : `Save${reviewState.dirtyCount > 0 ? ` (${reviewState.dirtyCount})` : ""}`}
                            </Button>
                        )}
                        {/* Disabled mid-save so exiting can't start a second,
                            overlapping save of the same edits (which could
                            create a new band twice). */}
                        <Button onClick={toggleReviewMode} disabled={exitingReview || reviewState.saving}>
                            {exitingReview ? "Saving…" : reviewMode ? "Exit Review Mode" : "Review Mode"}
                        </Button>
                    </div>
                </div>
            )}

            {reviewMode && canReview ? (
                <BandReviewTable
                    ref={reviewTableRef}
                    bands={bands}
                    isLoading={isLoading}
                    festivalId={festivalId}
                    onStateChange={setReviewState}
                    hideOtherReviewers={hideOtherReviewers}
                    hideRatedByMe={hideRatedByMe}
                    listeningPartyMode={listeningPartyMode && isAdmin}
                />
            ) : (
                <BandList
                    bands={bands}
                    isLoading={isLoading}
                    title={title}
                    onRemoveFromLineup={removeFromLineup}
                />
            )}
        </div>
    )
}

export default SingleLineup
